import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanSurfaceSnowGlide,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { normalizeSnowGlide } from "../../../carrier/snow/internal/normalizeSnowGlide";
import { planSnowGlide } from "../../../carrier/snow/internal/planSnowGlide";
import {
  HUMAN_SURFACE_DATA_AT_END,
  HUMAN_SURFACE_DATA_YIELDS,
} from "./HumanSurfaceData";

/*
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
    interrupts: HUMAN_SURFACE_DATA_AT_END,
    yields: HUMAN_SURFACE_DATA_YIELDS,
  });
}
