import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/**
 * Refuse a declared layer, or a part of one, that no law plays yet, by its name.
 * Left out in silence it would read as played.
 */
export function refuseUnplayedActing(
  id: string,
  row: Context.IProjection<Performance.IPerformer>,
): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> | null {
  const layers: Context.IData<Performance.IPerformer["layers"]> = row.child("layers")?.value;
  for (const [index, input] of (layers ?? []).entries()) {
    const layer: Context.IData<IAutoMovieMotionHumanLayer> =
      input.type === "scheduled" || input.type === "wholeFilm" ? input.layer : input;
    const path: readonly (string | number)[] =
      ["performers", id, "layers", index, ...(layer === input ? [] : ["layer"])];
    if (layer.type === "eyes" && layer.saccadeBlinkCoupling)
      return motionFailure("motion.layer", "service", "saccadeBlinkCoupling", "living eyes the engine plays",
        `The eyes of ${id} have an unsupported "saccadeBlinkCoupling".`, [...path, "saccadeBlinkCoupling"]);
    // The solve reads no wanted share of the weight yet.
    if (layer.type === "idle" && layer.weightShift)
      return motionFailure("motion.layer", "service", "weightShift", "an unrest the engine plays",
        `The unrest of ${id} has an unsupported "weightShift".`, [...path, "weightShift"]);
    if (layer.type === "speechCadence")
      return motionFailure("motion.layer", "service", layer.type, "a layer the engine plays",
        `Layer ${index} of ${id} has unsupported type "${layer.type}".`, path);
  }
  return null;
}
