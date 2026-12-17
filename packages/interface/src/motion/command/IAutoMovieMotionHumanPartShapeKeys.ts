import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChannel } from "../human/performance/AutoMovieMotionHumanChannel";

/**
 * Pass through body shapes stated over the entered root.
 *
 * A shape's yaw is relative to the entry and its lift is a share of stature.
 * A joint a shape leaves out keeps its entered angle.
 */
export interface IAutoMovieMotionHumanPartShapeKeys<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "shapeKeys";

  /** The shapes and the channels they write. */
  readonly props: {
    /**
     * Shapes in increasing time. Repeat a shape to hold it between two instants.
     *
     * @minItems 2
     */
    readonly keys: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];

    /** The written channels. Omission writes every channel. */
    readonly channels?: readonly AutoMovieMotionHumanChannel[];
  };
}
