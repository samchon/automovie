import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { HumanGraspTarget } from "../grasp-target/HumanGraspTarget";

/**
 * A prop affordance as a target at a film time, from its displayed frame. The
 * subject and the affordance are resolved to their records here, once.
 * Parameter context: The action's context.
 * Parameter subject: The prop.
 * Parameter id: The affordance id.
 * Returns: The target's reader, at a film time. It refuses when the prop declares
 * no such affordance or no colliders.
 */
export function prepareHumanGraspTarget(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
  id: string,
): (t: number) => IAutoMovieMotionHumanGrasp.ITarget {
  const prop: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const target: ReturnType<typeof HumanGraspTarget> = HumanGraspTarget(
    prop.prop,
    id,
  );
  return (t: number): IAutoMovieMotionHumanGrasp.ITarget =>
    target.at(prop.frame(t));
}
