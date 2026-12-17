import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HUMAN_AIMED_ROLL } from "./HUMAN_AIMED_ROLL";
import { prepareAimedRollBand } from "./prepareAimedRollBand";

/** Resolve only a native, free, single-axis turn on the actual opening pose. */
export function readAimedRollSeeds(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pose: IAutoMoviePose,
  family: IAutoMovieHumanLimbGoal.IFamily,
): readonly number[] | undefined {
  if (family.identity === undefined || !(HUMAN_AIMED_ROLL in family.identity) ||
      !("owner" in family) || !("at" in family)) return;
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const hand = `${side}Hand` as const;
  const bones = preparePoseBones(body, [upper, lower, hand])(pose);
  const shoulder = bones[AutoMovieCoreBoneIndex[upper]]!.worldPosition;
  const elbow = bones[AutoMovieCoreBoneIndex[lower]]!.worldPosition;
  const wrist = bones[AutoMovieCoreBoneIndex[hand]]!.worldPosition;
  const a = AutoMovieCoreVector3.distance(shoulder, elbow);
  const b = AutoMovieCoreVector3.distance(elbow, wrist);
  const bands = prepareAimedRollBand(
    shoulder,
    (angle) => family.at([angle]).point,
    Math.abs(a - b),
    a + b,
  );
  // When the shell admits the entire circle its centre is already the
  // preferred roll. A narrow band may lie between all coarse probes.
  return bands.map(([lo, hi]) => ((lo + hi) / 2 + 540) % 360 - 180);
}
