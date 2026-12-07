import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Bind a fixed posture transform to both full and selective plan reads.
 */
export function transformPosture(
  plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture">,
  transform: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture,
): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  function transformed(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      transform(read(t, projection, evaluation), t);
  }
  return {
    posture: transformed(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : {
          preparePosture: (channels) =>
            transformed(plan.preparePosture!(channels)),
        }),
  };
}
