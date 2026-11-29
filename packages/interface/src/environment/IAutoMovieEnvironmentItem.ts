import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieEnvironmentModule } from "./IAutoMovieEnvironmentModule";

/**
 * An occurrence of a named environment definition, with an optional rigid
 * placement.
 */
export interface IAutoMovieEnvironmentItem {
  /** Reusable definition instantiated with this occurrence's pose and id. */
  use: IAutoMovieEnvironmentModule;

  /**
   * Position in environment-local metres, or attachment to another item or its
   * anchor.
   */
  at?: IAutoMovieEnvironmentItem.Placement;

  /** Turn in the environment or anchor's frame, defaulting to the identity. */
  rotation?: IAutoMovieQuaternion;
}

export namespace IAutoMovieEnvironmentItem {
  /** Where an item stands: a local position or an attachment to an anchor. */
  export type Placement = IAbsolutePlacement | IAnchorPlacement;

  /** A position in environment-local metres. */
  export interface IAbsolutePlacement extends IAutoMovieVector3 {
    /**
     * Discriminant of the absolute placement; may be omitted, in which case the
     * coordinates and the missing `anchor` identify it.
     */
    type?: "absolute";

    /** Never present: an absolute placement attaches to no anchor. */
    anchor?: never;

    /** Never present: an absolute placement has no anchor offset. */
    offset?: never;
  }

  /**
   * An attachment to another item or one of its anchors, with an optional
   * offset.
   */
  export interface IAnchorPlacement {
    /**
     * Discriminant of the anchor placement; may be omitted, in which case the
     * present `anchor` identifies it.
     */
    type?: "anchor";

    /** Environment-relative item key or `item/anchor` path. */
    anchor: string;

    /** Translation in the anchor's frame in metres, defaulting to zero. */
    offset?: IAutoMovieVector3;

    /** Never present: an anchor placement states no absolute x. */
    x?: never;

    /** Never present: an anchor placement states no absolute y. */
    y?: never;

    /** Never present: an anchor placement states no absolute z. */
    z?: never;
  }
}
