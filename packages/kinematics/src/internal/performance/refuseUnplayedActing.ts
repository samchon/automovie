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
    const type: IAutoMovieMotionHumanLayer["type"] =
      input.type === "scheduled" || input.type === "wholeFilm" ? input.layer.type : input.type;
    if (type !== "affect" && type !== "breath")
      return motionFailure("motion.layer", "service", type, "a layer the engine plays",
        `Layer ${index} of ${id} has unsupported type "${type}".`,
        ["performers", id, "layers", index]);
  }
  if (row.child("profile")?.child("style")?.child("mood")?.value !== undefined)
    return motionFailure("motion.layer", "service", "mood", "a carriage the engine plays",
      `The style of ${id} has an unsupported "mood".`,
      ["performers", id, "profile", "style", "mood"]);
  return null;
}
