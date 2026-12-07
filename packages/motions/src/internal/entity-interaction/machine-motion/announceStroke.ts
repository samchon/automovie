import type { IAutoMovieMotionProp } from "@automovie/interface";

/** Publish a bounded actuator's departure and arrival. */
export function announceStroke<Link extends string>(
  result: IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  if (!result.success) return result;
  const { plan } = result;
  return {
    success: true,
    plan: {
      ...plan,
      instants: [
        { name: "depart", time: plan.start },
        { name: "arrive", time: plan.end },
      ],
    },
  };
}
