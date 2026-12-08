import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCarriedBy } from "./prepareCarriedBy";
import { rests } from "./rests";

/**
 * Whether a later stage keeps the prop just gripped where the hand closed on
 * it: a held stage on a fixed world frame whose motion of the prop is none.
 */
export function prepareStill<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanReach.IStage<Instant>,
  prop: string,
): (t: number) => boolean {
  const carried: (t: number) => IAutoMovieRigidTransform | undefined =
    prepareCarriedBy(context, stage, prop);
  return (t: number): boolean => {
    const motion: IAutoMovieRigidTransform | undefined = carried(t);
    return motion !== undefined && rests(motion);
  };
}
