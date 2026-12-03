import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/*
 * Apply the same decoration to the provisional action and to the action it
 * returns after placement, without advancing deferred preparation.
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
