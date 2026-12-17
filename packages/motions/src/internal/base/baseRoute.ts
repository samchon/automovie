import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { preparePlanHumanRoute } from "../locomotion/preparePlanHumanRoute";
import { measureHumanRoute } from "./measureHumanRoute";

/**
 * Measure a route before the act's phases are laid out: how long the body
 * takes to walk or run it in whole steps from the entry stance, and how many
 * steps it takes.
 */
export function baseRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRouteMeasure,
): IAutoMovieResult<IAutoMovieMotionHumanBase.IRouted, IAutoMovieMotionError, IAutoMovieMotionHumanBase.IRouted | null> {
  const prepared: IAutoMovieResult<ReturnType<ReturnType<typeof preparePlanHumanRoute>>, IAutoMovieMotionError, null> = readHumanValidation(context, () => preparePlanHumanRoute(
    context,
    props,
  )(0, (first: number): number => first));
  if (!prepared.success) return prepared;
  const routed: ReturnType<ReturnType<typeof preparePlanHumanRoute>> = prepared.value;
  if (!routed.success && routed.value === null)
    return { ...routed, value: null };
  const walks: readonly IHumanPlan[] = routed.value!.map(
    ({ plan }): IHumanPlan => plan,
  );
  return { ...routed, value: measureHumanRoute(walks) };
}
