import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { prepareHumanKissAction } from "./prepareHumanKissAction";

/**
 * Bring the lips to a partner's region, or share a presented-hand kiss.
 * @param context The performer, partner, region, hold and optional role.
 * @returns The prepared approach, contact and parting.
 * @throws {AutoMovieMotionHumanRefusal} For an unreachable region or invalid hand role.
 */
export function prepareHumanKiss(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...prepareHumanKissAction(context),
    family: "kiss",
  });
}
