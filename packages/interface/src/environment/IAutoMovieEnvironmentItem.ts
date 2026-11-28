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
    type?: "absolute";
    anchor?: never;
    offset?: never;
  }

  /**
   * An attachment to another item or one of its anchors, with an optional
   * offset.
   */
  export interface IAnchorPlacement {
    type?: "anchor";
    /** Environment-relative item key or `item/anchor` path. */
    anchor: string;

    /** Translation in the anchor's frame in metres, defaulting to zero. */
    offset?: IAutoMovieVector3;
    x?: never;
    y?: never;
    z?: never;
  }
}
