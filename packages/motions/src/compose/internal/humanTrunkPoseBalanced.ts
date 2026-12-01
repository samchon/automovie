import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_BALANCE_REACH } from "./HUMAN_BALANCE_REACH";
import { humanBalanceMargin } from "./humanBalanceMargin";
import { humanBalanceOffset } from "./humanBalanceOffset";
import { humanBalanceShift } from "./humanBalanceShift";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { placeHumanRoot } from "./placeHumanRoot";

/*
 * The hips' backward shift along the heading that puts the centre of mass of
 * an extended posture over the feet where they bear (`humanBalanceShift`
 * within `HUMAN_BALANCE_REACH`).
 * Parameter body: The body.
 * Parameter extended: The posture at a limb's fullest extension.
 * Returns: Metres, positive back.
 * `base` on `balance` when the nearest place of the hips the search reaches
 * still leaves the centre of mass outside the feet.
 */
export function humanTrunkPoseBalanced(
  body: IAutoMovieMotionHumanBody,
  extended: IAutoMovieMotionHumanPosture,
): number {
  function shifted(b: number): IAutoMovieMotionHumanPosture {
    return placeHumanRoot(extended, {
      point: { x: 0, y: 0, z: -b },
      yaw: 0,
    });
  }
  const back: number = humanBalanceShift(
    body,
    shifted,
    // The extended posture is the caller's, so its hips may stand anywhere
    // the planted legs let them: a body tipped whole about its feet has
    // them most of a leg's length ahead.
    HUMAN_BALANCE_REACH,
  );
  // No place of the hips holds the pose when the nearest one still leaves
  // the centre of mass outside the feet.
  const margin: number = humanBalanceMargin(body, shifted(back));
  if (back !== 0 && margin <= 0) {
    const ahead: number = humanBalanceOffset(body, shifted(back));
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "balance",
      value: Number(ahead.toFixed(4)),
      feasible: { kind: "range", minimum: null, maximum: 0, unit: "m" },
      reason: `the extended pose cannot be balanced over the feet: with the hips ${(back * 1000).toFixed(0)} mm back, the nearest place the search reaches, the centre of mass still stands ${(ahead * 1000).toFixed(0)} mm ahead of the middle of the feet where they bear and ${(-margin * 1000).toFixed(0)} mm outside the feet`,
      fix: "pitch the trunk less, hold the limbs nearer, or give the body a support or a step",
    });
  }
  return back;
}
