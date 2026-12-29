import type { IAutoMovieVector2 } from "@automovie/interface";

/** One straight segment in a keyed 2D chain. */
export interface IKeyedSegmentLine {
  readonly type: "line";
  /** Authored identifier unique within the chain. */
  readonly key: string;
  /** End corner of this segment in metres. */
  readonly to: IAutoMovieVector2;
  /** Optional rounding radius at the corner leaving this segment, metres. */
  readonly round?: number;
}
