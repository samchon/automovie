import type { IMotionKeyHull } from "../prepareMotionKeyBounds";
import type { ILaneSpan } from "./ILaneSpan";

/** One prepared key span with its lanes, hulls and speed bound. */
export interface ISpan {
  readonly stop: boolean;
  readonly lanes: readonly ILaneSpan[];
  readonly hulls: readonly IMotionKeyHull[];
  readonly speedBound: number;
  readonly peak: number | undefined;
}
