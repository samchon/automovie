import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { STILL_RINGS_BANDS } from "../suspended-apparatus/STILL_RINGS_BANDS";
import { STILL_RINGS_REFERENCE } from "../suspended-apparatus/STILL_RINGS_REFERENCE";
import { SUSPENDED_COLORS } from "../suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../suspended-apparatus/SUSPENDED_DRESSES";

type Measure = IStandingBodies.Measure;

/** Straight sections of a wooden ring. */
const SECTIONS: number = 12;

/**
 * Length of one of them for one of the ring's radius to the middle of a section, twice the
 * tangent of 15 degrees.
 */
const SECTION: Measure = M.less(4, M.times(2, M.root(3)));

const SIDES = [
  { name: "left", side: 1 },
  { name: "right", side: -1 },
] as const;

/**
 * Two wooden rings, each on a strap under a cable, below the beam of a braced frame.
 *
 * Strap and cable are straight, as the weight of a gymnast holds them. Each ring swings, sways
 * and turns about the place where its cable leaves the beam, and four taut cables hold the
 * frame to the floor.
 */
export function declareStillRingsPart(
  input: AutoMovieArchetypeStillRings.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (
    dimension:
      | "opening" | "diameter" | "innerHeight" | "suspension" | "spacing" | "strapLength" | "strapWidth",
  ): Measure => bandMiddle(STILL_RINGS_BANDS[dimension]!);
  const {
    opening = rule("opening"),
    diameter = rule("diameter"),
    innerHeight = rule("innerHeight"),
    suspension = rule("suspension"),
    spacing = rule("spacing"),
    strapLength = rule("strapLength"),
    strapWidth = rule("strapWidth"),
    massKg = 147,
    ringKg = 0.3,
    strapKg = 0.15,
    cableKg = 0.3,
    ...size
  } = { ...STILL_RINGS_REFERENCE, ...input };
  const colors = { ...SUSPENDED_COLORS.stillRings, ...input.colors };
  const dress = (piece: string) => dressOf(SUSPENDED_DRESSES.stillRings, piece);
  const steel = { material: "steel", weight: { type: "allocated" } } as const;
  const pivot: Measure = M.plus(innerHeight, suspension);
  const head: Measure = M.plus(pivot, size.beamHeight);
  const tube: Measure = M.times(0.5, diameter);
  const radius: Measure = M.plus(M.times(0.5, opening), tube);
  const middle: Measure = M.plus(innerHeight, M.times(0.5, opening));
  const strapFoot: Measure = M.plus(innerHeight, opening, diameter);
  const strapTop: Measure = M.plus(strapFoot, strapLength);
  const guy: Measure = M.times(0.5, size.guyDiameter);

  const frame: Record<string, IStandingBodies.Solid> = {
    beam: {
      ...steel,
      color: colors.frame,
      shape: { type: "box", width: size.beamLength, height: size.beamHeight, depth: size.beamDepth },
      at: [0, M.plus(pivot, M.times(0.5, size.beamHeight)), 0],
      drawing: dress("beam"),
    },
  };
  const bodies: Record<string, IStandingBodies.IBody> = {};
  const joints: Record<string, IStandingBodies.IJoint> = {};
  for (const { name, side } of SIDES) {
    // Each post stands under an end of the beam.
    const post: Measure = M.times(M.times(0.5, side), M.less(size.beamLength, size.post));
    frame[`${name}Post`] = {
      ...steel,
      color: colors.frame,
      shape: { type: "box", width: size.post, height: M.less(pivot, size.footHeight), depth: size.post },
      at: [post, M.times(0.5, M.plus(pivot, size.footHeight)), 0],
      drawing: dress(`${name}-post`),
    };
    frame[`${name}Foot`] = {
      ...steel,
      color: colors.feet,
      shape: { type: "box", width: size.footWidth, height: size.footHeight, depth: size.footDepth },
      at: [post, M.times(0.5, size.footHeight), 0],
      drawing: dress(`${name}-foot`),
    };
    for (const [way, ahead] of [["Front", 1], ["Back", -1]] as const) {
      frame[`${name}${way}Brace`] = {
        ...steel,
        color: colors.frame,
        ...strutBetween(
          [post, size.footHeight, M.times(ahead, size.braceReach)],
          [post, M.plus(size.footHeight, size.braceHeight), 0],
          M.times(0.5, size.brace),
        ),
        drawing: dress(`${name}-brace-${ahead}`),
      };
      frame[`${name}${way}Guy`] = {
        ...steel,
        color: colors.guys,
        ...strutBetween(
          [M.times(M.times(0.5, side), size.guySpan), guy, M.times(M.times(0.5, ahead), size.guyDepth)],
          // Made fast just under the top of the beam.
          [M.times(M.times(0.5, side), size.beamLength), M.less(head, guy), 0],
          guy,
        ),
      };
    }

    const x: Measure = M.times(M.times(0.5, side), spacing);
    const hung: IStandingBodies.Point = [x, pivot, 0];
    const move = (
      parent: string,
      child: string,
      turn: IStandingBodies.Turn,
      travel: Measure,
    ): IStandingBodies.IJoint => ({
      type: "hinge", parent, child, at: hung, turn, range: [M.times(-1, travel), travel],
    });
    joints[`${name}Pivot`] = move("frame", `${name}Swinging`, PART_FRAMES.Y_TO_POS_X_ROLL, size.swing);
    joints[`${name}Sway`] = move(`${name}Swinging`, `${name}Swaying`, PART_FRAMES.Y_TO_POS_Z, size.sway);
    joints[`${name}Twist`] = move(`${name}Swaying`, `${name}Ring`, PART_FRAMES.IDENTITY, 180);
    bodies[`${name}Swinging`] = {};
    bodies[`${name}Swaying`] = {};
    bodies[`${name}Ring`] = {
      solids: {
        cable: {
          material: "steel",
          color: colors.cables,
          weight: { type: "measured", kg: cableKg },
          shape: roundRod(M.less(pivot, strapTop), M.times(0.5, size.cable)),
          at: [x, strapTop, 0],
          drawing: dress(`${name}-cable`),
        },
        strap: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "measured", kg: strapKg },
          shape: { type: "box", width: strapWidth, height: strapLength, depth: size.strapThickness },
          at: [x, M.plus(strapFoot, M.times(0.5, strapLength)), 0],
          drawing: dress(`${name}-strap`),
        },
        ring: {
          material: "wood",
          color: colors.rings,
          weight: { type: "measured", kg: ringKg },
          shape: {
            type: "torus",
            radius,
            tube,
            sides: 8,
            segments: SECTIONS,
            // The first section lies level at the bottom, where a hand holds it.
            arc: { from: M.less(270, M.over(180, SECTIONS)), to: M.less(630, M.over(180, SECTIONS)) },
            radii: "face",
          },
          at: [x, middle, 0],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          drawing: dress(`${name}-ring`),
        },
      },
      sites: {
        [`${name}Grip`]: {
          at: [x, M.less(innerHeight, tube), 0],
          surface: { type: "span", length: M.times(SECTION, radius), radius: tube },
          holds: { turnX: { type: "open" } },
        },
      },
    };
  }
  return declareStandingBodies({
    base: "frame",
    bodies: { frame: { solids: frame }, ...bodies },
    joints,
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry(
          ["Grip", "Pivot", "Sway", "Twist"].map((of) => [`left${of}`, `right${of}`] as const),
          SIDES.flatMap(({ name }) => [`${name}Sway`, `${name}Twist`]),
        ),
      ],
    },
  });
}
