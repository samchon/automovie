import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
} from "@automovie/interface";

import { aimedPoint } from "./aimedPoint";
import type { IAimedPoint } from "./IAimedPoint";

/** A reach between two places that the clock can measure. */
export function aimedFrames(
  length: Context.IData<IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport>,
): { from: IAimedPoint; to: IAimedPoint } | undefined {
  const { reach } = length;
  if (typeof reach === "number" || reach.type !== "frames" ||
      (length.type === "aimed" && typeof length.target !== "number")) return undefined;
  const from = aimedPoint(reach.from), to = aimedPoint(reach.to);
  return from && to && { from, to };
}
