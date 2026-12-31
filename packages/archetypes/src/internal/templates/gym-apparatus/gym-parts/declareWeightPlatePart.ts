import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeWeightPlate } from "../../../../templates/gym/AutoMovieArchetypeWeightPlate";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";
import { WEIGHT_PLATE_COLOR } from "../strength-equipment/WEIGHT_PLATE_COLOR";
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
  if (input.openings === undefined) return buildPlate(input);
  const units = {
    diameter: "m", thickness: "m", bore: "m", sleeveDiameter: "m", massKg: "kg",
    inner: "m", outer: "m", span: "degrees", rise: "degrees", half: "degrees",
    rimMiddle: "m", mouthX: "m", mouthY: "m", halfChord: "m",
  } as const;
  type Dimension = keyof typeof units;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "weightPlate",
    units,
    unseeded: "midpoint",
    laws: {
      rimMiddle: {
        operator: "+",
        left: { operator: "*", left: 0.25, right: { dimension: "diameter" } },
        right: { operator: "*", left: 0.5, right: { dimension: "outer" } },
      },
      half: { operator: "*", left: 0.5, right: { dimension: "span" } },
      mouthX: { type: "projection", length: "rimMiddle", angle: "rise", axis: "along" },
      mouthY: { type: "projection", length: "rimMiddle", angle: "rise", axis: "across" },
      halfChord: { type: "projection", length: "rimMiddle", angle: "half", axis: "across" },
    },
  };
  const sizes: Readonly<Partial<Record<Dimension, Measure>>> = {
    diameter: input.diameter ?? 0.45,
    thickness: input.thickness ?? 0.058,
    bore: input.bore ?? 0.0505,
    sleeveDiameter: input.sleeveDiameter ?? 0.05,
    massKg: input.massKg ?? 25,
    ...input.openings,
  };
  const names = Object.keys(units) as Dimension[];
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of names) {
    const value: Measure | undefined = sizes[name];
    if (value !== undefined) bindings[name] = value;
  }
  const size: Readonly<Record<Dimension, Measure>> = {
    diameter: { dimension: "diameter" },
    thickness: { dimension: "thickness" },
    bore: { dimension: "bore" },
    sleeveDiameter: { dimension: "sleeveDiameter" },
    massKg: { dimension: "massKg" },
    span: { dimension: "span" },
    inner: { dimension: "inner" },
    outer: { dimension: "outer" },
    rimMiddle: { dimension: "rimMiddle" },
    rise: { dimension: "rise" },
    half: { dimension: "half" },
    mouthX: { dimension: "mouthX" },
    mouthY: { dimension: "mouthY" },
    halfChord: { dimension: "halfChord" },
  };
  const plate: IAutoMoviePartAssembly = buildPlate({ ...input, ...size }, size);
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(plate, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", plate),
  });
}

function buildPlate(
  input: AutoMovieArchetypeWeightPlate.IPartParams,
  openings?: Readonly<Record<"inner" | "outer" | "half" | "rise" | "mouthX" | "mouthY" | "halfChord", Measure>>,
): IAutoMoviePartAssembly {
  // A competition disc of 25 kg.
  const {
    diameter = 0.45,
    thickness = 0.058,
    bore = 0.0505,
    massKg = 25,
    material = "rubber",
  } = input;
  const radius: Measure = MEASURE.times(0.5, diameter);
  const hole: Measure = MEASURE.times(0.5, bore);
  const [back, front]: Measure[] = [MEASURE.times(-0.5, thickness), MEASURE.times(0.5, thickness)];
  /** A piece as thick as the plate, which takes its share of the matter by volume. */
  const piece = (
    name: string,
    shape: IStandingBodies.ISolid["shape"],
  ): Record<string, IStandingBodies.IWeighed> => ({
    [name]: {
      shape,
      at: [0, radius, back!],
      turn: PART_FRAMES.Y_TO_POS_Z,
      material,
      color: input.color ?? WEIGHT_PLATE_COLOR,
      weight: { type: "allocated" },
      drawing: dressOf(STRENGTH_DRESSES.weightPlate, name),
    },
  });
  /** A hold in the middle plane of the plate, relative to the hub. */
  const spoke = (
    side: 1 | -1,
    angle: Measure,
    x: Measure,
    y: Measure,
    length: Measure,
  ): IStandingBodies.ISite => ({
    at: [MEASURE.times(side, x), MEASURE.plus(radius, y), 0],
    turn: turnedFrame("z", MEASURE.times(side, MEASURE.less(angle, 90))),
    surface: { type: "rectangle", width: length, depth: thickness },
  });
  const solids: Record<string, IStandingBodies.IWeighed> = {};
  const mouths: Record<string, IStandingBodies.ISite> = {};
  if (openings === undefined)
    Object.assign(solids, piece("disc", roundRod(thickness, radius, radius, hole)));
  else {
    const { inner, outer, half, rise, mouthX, mouthY, halfChord } = openings;
    const web = (from: Measure, to: Measure): IStandingBodies.ISolid["shape"] => ({
      type: "tube",
      stations: [
        { y: 0, inner, outer },
        { y: thickness, inner, outer },
      ],
      arc: { from, to },
    });
    // A wall's angles run from `+X` toward the floor, so an opening on that side that rises
    // by an angle lies at minus that angle.
    Object.assign(
      solids,
      piece("hub", roundRod(thickness, inner, inner, hole)),
      piece("rim", roundRod(thickness, radius, radius, outer)),
      piece("webLower", web(MEASURE.less(half, rise), MEASURE.less(MEASURE.plus(180, rise), half))),
      piece("webUpper", web(MEASURE.plus(180, rise, half), MEASURE.less(MEASURE.less(360, rise), half))),
    );
    const chord = MEASURE.times(2, halfChord);
    mouths["leftMouth"] = spoke(1, rise, mouthX, mouthY, chord);
    mouths["rightMouth"] = spoke(-1, rise, mouthX, mouthY, chord);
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
          topRimEdge: spoke(1, 90, 0, radius, radius),
          leftRimEdge: spoke(1, 0, radius, 0, radius),
          rightRimEdge: spoke(-1, 0, radius, 0, radius),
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
