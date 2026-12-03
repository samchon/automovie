import type { IAutoMovieQuaternion } from "../geometry/IAutoMovieQuaternion";
import type { IAutoMovieEnvironmentItemAbsolutePlacement } from "./IAutoMovieEnvironmentItemAbsolutePlacement";
import type { IAutoMovieEnvironmentItemAnchorPlacement } from "./IAutoMovieEnvironmentItemAnchorPlacement";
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
  at?: IAutoMovieEnvironmentItem.IPlacement;

  /** Turn in the environment or anchor's frame, defaulting to the identity. */
  rotation?: IAutoMovieQuaternion;
}

/** Placement of an environment item. */
export namespace IAutoMovieEnvironmentItem {
  /** Where an item stands: a local position or an attachment to an anchor. */
  export type IPlacement =
    | IAutoMovieEnvironmentItemAbsolutePlacement
    | IAutoMovieEnvironmentItemAnchorPlacement;
}
