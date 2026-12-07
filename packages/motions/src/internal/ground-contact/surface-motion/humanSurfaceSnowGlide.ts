import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanSurfaceSnowGlide,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { normalizeSnowGlide } from "../../snow/normalizeSnowGlide";
import { planSnowGlide } from "../../surface-glide/planSnowGlide";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Traverse a snow plane through an edge change or a Nordic pole stroke.
 */
export function humanSurfaceSnowGlide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanSurfaceSnowGlide = normalizeSnowGlide(
    context.params,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...planSnowGlide({ ...context, params }),
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
  });
}
