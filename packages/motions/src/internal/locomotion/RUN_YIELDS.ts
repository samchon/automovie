import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * What a run lets an overlay take: the arms it would swing, the hands, the
 * head, and the trunk a throw, a pass or a shot on the run turns (Wagner et
 * al. 2011: the trunk's rotation carries an overarm throw's speed), while the
 * run carries the body by its root and legs; the run's own trunk shows only
 * where no overlay claims it.
 */
export const RUN_YIELDS: NonNullable<IAutoMovieMotionHumanActionLaw["yields"]> = [
  "trunk",
  "head",
  "leftHand",
  "rightHand",
  "leftArm",
  "rightArm",
];
