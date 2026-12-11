import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { prepareHumanKissAction } from "./prepareHumanKissAction";

/**
 * Bring the lips to a partner's region, or share a presented-hand kiss.
 * @param context The performer, partner, region, hold and optional role.
 * @returns The prepared approach, contact and parting.
 */
export function prepareHumanKiss(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const result: ReturnType<typeof prepareHumanKissAction> = prepareHumanKissAction(context);
  return result.success
    ? { ...result, value: AutoMovieMotionHumanAuthoring.prepare(context, { ...result.value, family: "kiss" }) }
    : result;
}
