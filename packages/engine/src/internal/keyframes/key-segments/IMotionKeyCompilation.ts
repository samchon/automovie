import type { ILane } from "./ILane";
import type { ISpan } from "./ISpan";

/** The admitted lanes of a channel and its prepared spans. */
export interface IMotionKeyCompilation {
  readonly success: true;
  readonly lanes: readonly ILane[];
  readonly spans: readonly ISpan[];
}
