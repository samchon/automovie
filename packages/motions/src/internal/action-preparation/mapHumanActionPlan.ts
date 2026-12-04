import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/**
 * Decorate a provisional action and the action produced after placement.
 *
 * Bind the original plan as the receiver when deferred preparation runs.
 */
export function mapHumanActionPlan(
  source: IAutoMovieMotionHumanActionPlan,
  map: (plan: IAutoMovieMotionHumanActionPlan) => IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const plan: IAutoMovieMotionHumanActionPlan = map(source);
  const { prepare }: IAutoMovieMotionHumanActionPlan = source;
  return prepare === undefined
    ? plan
    : { ...plan, prepare: () => mapHumanActionPlan(prepare.call(source), map) };
}
