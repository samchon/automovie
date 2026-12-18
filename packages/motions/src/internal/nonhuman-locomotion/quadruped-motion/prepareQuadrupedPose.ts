import type { IAutoMovieMotionLegged } from "@automovie/interface";

import { pose } from "../legged-motion/pose";
import { validateLeggedPreparation } from "../validateLeggedPreparation";

/** Fit the keys and report any refusal against the posed animal. */
export function prepareQuadrupedPose<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: IAutoMovieMotionLegged.IPose<Gait, Effector, Link>,
): IAutoMovieMotionLegged.IPoseResult<Link> {
  return validateLeggedPreparation(
    pose<Gait, Effector, Link>(props),
    ({ value }) => value,
    "pose",
    props.entity.id,
  );
}
