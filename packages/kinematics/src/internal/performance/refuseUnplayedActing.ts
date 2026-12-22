import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/**
 * Refuse a declared layer or carriage that no law plays yet, by its name. Left
 * out in silence it would read as played.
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
    if (layer.type === "eyes") {
      const field: "fixationScan" | "saccadeBlinkCoupling" | null = layer.fixationScan !== undefined
        ? "fixationScan" : layer.saccadeBlinkCoupling ? "saccadeBlinkCoupling" : null;
      if (field) return motionFailure("motion.layer", "service", field, "living eyes the engine plays",
        `The eyes of ${id} have an unsupported "${field}".`, [...path, field]);
    } else if (layer.type !== "affect" && layer.type !== "breath")
      return motionFailure("motion.layer", "service", layer.type, "a layer the engine plays",
        `Layer ${index} of ${id} has unsupported type "${layer.type}".`, path);
  }
  if (row.child("profile")?.child("style")?.child("mood")?.value !== undefined)
    return motionFailure("motion.layer", "service", "mood", "a carriage the engine plays",
      `The style of ${id} has an unsupported "mood".`,
      ["performers", id, "profile", "style", "mood"]);
  return null;
}
