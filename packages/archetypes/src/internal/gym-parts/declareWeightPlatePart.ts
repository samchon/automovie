import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWeightPlate } from "../../models/gym/AutoMovieArchetypeWeightPlate";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";
import { sleeveFit } from "./sleeveFit";

type Measure = IStandingBodies.Measure;

/**
 * A plate that stands on its rim over the origin, its axis along `Z`.
 *
 * A plate with openings is an inner ring and an outer one with a web between them above the
 * two openings and one below.
 */
export function declareWeightPlatePart(
  input: AutoMovieArchetypeWeightPlate.IPartParams = {},
): IAutoMoviePartAssembly {
  // A competition disc of 25 kg.
  const {
    diameter = 0.45,
    thickness = 0.058,
    bore = 0.0505,
    massKg = 25,
    material = "rubber",
    openings,
  } = input;
  const radius: Measure = M.times(0.5, diameter);
  const hole: Measure = M.times(0.5, bore);
  const [back, front]: Measure[] = [M.times(-0.5, thickness), M.times(0.5, thickness)];
  /** A piece as thick as the plate, whose share of the matter is that of its face. */
  const piece = (
    name: string,
    shape: IStandingBodies.ISolid["shape"],
    share: Measure,
  ): Record<string, IStandingBodies.IShared> => ({
    [name]: {
      shape,
      at: [0, radius, back!],
      turn: PART_FRAMES.Y_TO_POS_Z,
      material,
      share,
      drawing: dressOf(STRENGTH_DRESSES.weightPlate, name),
    },
  });
  const between = (outer: Measure, inner: Measure): Measure =>
    M.less(M.times(outer, outer), M.times(inner, inner));
  /** On the middle plane of the plate, `away` from its axis at an angle from level. */
  const spoke = (
    side: 1 | -1,
    angle: Measure,
    away: Measure,
    length: Measure,
  ): IStandingBodies.ISite => ({
    at: [
      M.times(side, M.times(away, M.cosine(angle))),
      M.plus(radius, M.times(away, M.sine(angle))),
      0,
    ],
    turn: turnedFrame("z", M.times(side, M.less(angle, 90))),
    surface: { type: "rectangle", width: length, depth: thickness },
  });
  const solids: Record<string, IStandingBodies.IShared> = {};
  const mouths: Record<string, IStandingBodies.ISite> = {};
  if (openings === undefined)
    Object.assign(solids, piece("disc", roundRod(thickness, radius, radius, hole), 1));
  else {
    const { inner, outer, span, rise } = openings;
    const web = (from: Measure, to: Measure): IStandingBodies.ISolid["shape"] => ({
      type: "tube",
      stations: [
        { y: 0, inner, outer },
        { y: thickness, inner, outer },
      ],
      arc: { from, to },
    });
    const half: Measure = M.times(0.5, span);
    /** A web reaches from one opening to the other, farther round below raised ones. */
    const webShare = (side: 1 | -1): Measure =>
      M.times(
        M.over(M.less(M.plus(180, M.times(2 * side, rise)), span), 360),
        between(outer, inner),
      );
    // A wall's angles run from `+X` toward the floor, so an opening on that side that rises
    // by an angle lies at minus that angle.
    Object.assign(
      solids,
      piece("hub", roundRod(thickness, inner, inner, hole), between(inner, hole)),
      piece("rim", roundRod(thickness, radius, radius, outer), between(radius, outer)),
      piece(
        "webLower",
        web(M.less(half, rise), M.less(M.plus(180, rise), half)),
        webShare(1),
      ),
      piece(
        "webUpper",
        web(M.plus(180, rise, half), M.less(M.less(360, rise), half)),
        webShare(-1),
      ),
    );
    const middle: Measure = M.times(0.5, M.plus(outer, radius));
    const chord: Measure = M.times(2, M.times(middle, M.sine(half)));
    mouths["leftMouth"] = spoke(1, rise, middle, chord);
    mouths["rightMouth"] = spoke(-1, rise, middle, chord);
  }
  const face = (
    z: Measure,
    turn: IStandingBodies.Turn,
  ): IStandingBodies.ISite => ({
    at: [0, radius, z],
    turn,
    surface: { type: "rectangle", width: diameter, depth: diameter },
  });
  // Both go through the plate the same way, so that a plate on a sleeve or on another plate
  // leaves `next` for the one after it.
  const through = (z: Measure): IStandingBodies.IPlace => ({
    at: [0, radius, z],
    turn: PART_FRAMES.Y_TO_POS_Z,
  });
  const [boreAt, nextAt] = [through(back!), through(front!)];
  const round = { type: "round", radius: hole } as const;
  return declareStandingBodies({
    base: "plate",
    bodies: {
      plate: {
        solids,
        ports: {
          bore: { ...boreAt, accepts: "base", fit: sleeveFit(bore, input) },
          next: { ...nextAt, fit: sleeveFit(input.sleeveDiameter ?? 0.05, input) },
        },
        sites: {
          bore: { ...boreAt, surface: round },
          next: { ...nextAt, surface: round },
          frontFace: face(front!, PART_FRAMES.Y_TO_POS_Z),
          backFace: face(back!, PART_FRAMES.Y_TO_NEG_Z),
          topRimEdge: spoke(1, 90, radius, radius),
          leftRimEdge: spoke(1, 0, radius, radius),
          rightRimEdge: spoke(-1, 0, radius, radius),
          ...mouths,
        },
      },
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftRimEdge", "rightRimEdge"],
          ...(openings === undefined ? [] : [["leftMouth", "rightMouth"] as const]),
        ]),
      ],
    },
  });
}
