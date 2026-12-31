import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWristRoller } from "../../../../templates/gym/AutoMovieArchetypeWristRoller";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { followingJoint } from "../part-templates/followingJoint";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

type Measure = IStandingBodies.Measure;

/**
 * A bar along `X` whose middle winds up a strap that hangs from its far side.
 *
 * The strap winds at the radius of the middle, so its clip rises by the arc that the bar turns,
 * until the strap is all but on the bar. The strap is a flat band drawn from the bar to the
 * clip wherever the clip is.
 */
export function declareWristRollerPart({
  length = 0.3937,
  diameter = 0.0508,
  hand = 0.1524,
  core = 0.04,
  strap = 1.4859,
  cord = 0.01,
  clip = 0.06,
  massKg = 3.18,
  material = "steel",
  ...input
}: AutoMovieArchetypeWristRoller.IPartParams = {}): IAutoMoviePartAssembly {
  const colors = { ...STRENGTH_COLORS.wristRoller, ...input.colors };
  const wound: Measure = MEASURE.times(0.5, core);
  const slim: Measure = MEASURE.times(0.5, cord);
  const middle: Measure = MEASURE.less(MEASURE.times(0.5, length), hand);
  const rise: Measure = MEASURE.less(strap, core);
  const hung: Measure = MEASURE.times(-1, strap);
  // Metres of the strap for a degree of the bar.
  const arc: Measure = MEASURE.times(MEASURE.over(Math.PI, 180), wound);
  const dress = (piece: string) => dressOf(STRENGTH_DRESSES.wristRoller, piece);
  const solids: Record<string, IStandingBodies.Solid> = {
    middle: {
      shape: roundRod(MEASURE.times(2, middle), wound),
      at: [MEASURE.times(-1, middle), 0, 0],
      turn: PART_FRAMES.Y_TO_POS_X_ROLL,
      material,
      color: colors.bar,
      weight: { type: "allocated" },
      drawing: dress("middle"),
    },
  };
  const sites: Record<string, IStandingBodies.ISite> = {};
  for (const [name, side, turn] of [
    ["left", 1, PART_FRAMES.Y_TO_POS_X_ROLL],
    ["right", -1, PART_FRAMES.Y_TO_NEG_X_ROLL],
  ] as const) {
    solids[`${name}Handle`] = {
      shape: roundRod(hand, MEASURE.times(0.5, diameter)),
      at: [MEASURE.times(side, middle), 0, 0],
      turn,
      material: "rubber",
      color: colors.grips,
      weight: { type: "allocated" },
      drawing: dress(`grip-${name}`),
    };
    sites[`${name}Grip`] = {
      at: [MEASURE.times(side, MEASURE.plus(middle, MEASURE.times(0.5, hand))), 0, 0],
      surface: { type: "span", length: hand, radius: MEASURE.times(0.5, diameter) },
      holds: { turnX: { type: "open" } },
    };
  }
  /** One edge of the strap, from the bar down to the clip. */
  const edge = (side: 1 | -1) => [
    { on: "held", at: [MEASURE.times(side, slim), 0, wound] },
    { on: "hook", at: [MEASURE.times(side, slim), hung, wound] },
  ] as const;
  return declareStandingBodies({
    base: "held",
    bodies: {
      held: {},
      roller: { solids, sites },
      hook: {
        solids: {
          clip: {
            shape: roundRod(clip, slim),
            at: [0, hung, wound],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            material,
            color: colors.bar,
            weight: { type: "allocated" },
            drawing: dress("clip"),
          },
        },
        sites: {
          load: {
            at: [0, MEASURE.less(hung, clip), wound],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "point" },
          },
        },
      },
    },
    joints: {
      // The top of the bar comes toward the user as the strap winds up.
      turn: {
        type: "hinge", parent: "held", child: "roller",
        turn: PART_FRAMES.Y_TO_NEG_X_ROLL, range: [0, MEASURE.over(rise, arc)],
      },
      raise: {
        type: "slide", parent: "held", child: "hook",
        at: [0, hung, wound], range: [0, rise], drive: "follower",
      },
    },
    webs: { strap: { lines: [edge(1), edge(-1)], material: "fabric", color: colors.strap } },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])],
      couplings: [followingJoint("raise", "turn", arc)],
    },
  });
}
