import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/**
 * Keep a foot writer around both the provisional and the placed plan.
 */
export function preparePlan(
  plan: IAutoMovieMotionHumanActionPlan,
  wrap: (
    read: IAutoMovieMotionHumanActionPlan.Read,
  ) => IAutoMovieMotionHumanActionPlan.Read,
): IAutoMovieMotionHumanActionPlan {
  const { prepare, preparePosture, ...source } = plan;
  return {
    ...source,
    posture: wrap(plan.posture),
    ...(preparePosture === undefined
      ? {}
      : {
          preparePosture: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanActionPlan.Read =>
            wrap(preparePosture.call(plan, channels)),
        }),
    ...(prepare === undefined
      ? {}
      : { prepare: (): IAutoMovieMotionHumanActionPlan => preparePlan(prepare.call(plan), wrap) }),
  };
}
