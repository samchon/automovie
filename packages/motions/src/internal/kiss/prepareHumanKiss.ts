import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKiss,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { compileHumanKiss } from "./compileHumanKiss";

/**
 * Bring the lips to a partner's region, or share a presented-hand kiss.
 * @param context The performer, partner, region, hold and optional role.
 * @returns The prepared approach, contact and parting.
 */
export function prepareHumanKiss(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compileHumanKiss(context, {});
}
