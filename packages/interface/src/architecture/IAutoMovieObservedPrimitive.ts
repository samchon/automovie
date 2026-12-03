import type { IAutoMovieObservedPrimitiveArc } from "./IAutoMovieObservedPrimitiveArc";
import type { IAutoMovieObservedPrimitiveLevelMarker } from "./IAutoMovieObservedPrimitiveLevelMarker";
import type { IAutoMovieObservedPrimitiveLine } from "./IAutoMovieObservedPrimitiveLine";
import type { IAutoMovieObservedPrimitivePolyline } from "./IAutoMovieObservedPrimitivePolyline";
import type { IAutoMovieObservedPrimitiveRegion } from "./IAutoMovieObservedPrimitiveRegion";
import type { IAutoMovieObservedPrimitiveText } from "./IAutoMovieObservedPrimitiveText";

/**
 * One raw mark read from a frame, before any interpretation.
 *
 * A primitive says what is on the sheet, never what it means. Two readers who
 * disagree about a wall still agree about the two lines they both saw, which is
 * what keeps the disagreement recoverable.
 *
 * Every point must lie inside its frame's extent. The tagged `type` fixes each
 * family's point count and whether it carries literal text. Only `line`,
 * `polyline`, and `region` marks can be promoted to metric geometry; an `arc`,
 * `text`, or `level-marker` mark is recorded but withheld as unsupported
 * geometry.
 */
export type IAutoMovieObservedPrimitive =
  | IAutoMovieObservedPrimitiveLine
  | IAutoMovieObservedPrimitiveArc
  | IAutoMovieObservedPrimitivePolyline
  | IAutoMovieObservedPrimitiveRegion
  | IAutoMovieObservedPrimitiveText
  | IAutoMovieObservedPrimitiveLevelMarker;

/** Observed mark families. */
export namespace IAutoMovieObservedPrimitive {
  /** The mark family discriminator. */
  export type Type = IAutoMovieObservedPrimitive["type"];

  /** Identity and source frame shared by every mark. */
  export interface IBase {
    /** Stable, non-blank primitive identity, unique within the document. */
    id: string;

    /** Frame this mark was read from. */
    frame: string;
  }
}
