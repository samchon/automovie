import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { ILeafPart } from "./ILeafPart";

/** A span in which no leaf of a predicate changes its part. */
export interface IJudgedWindow {
  readonly interval: IAutoMovieMotionInterval;

  /** The part of each leaf that holds here, or `null` for one that was not asked. It may reach beyond the span. */
  readonly parts: readonly (ILeafPart | null)[];

  /** By how much the whole predicate is missed here. */
  readonly miss: IEnclosed;
}
