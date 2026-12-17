import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieEnvironmentItemAbsolutePlacement } from "./IAutoMovieEnvironmentItemAbsolutePlacement";
import type { IAutoMovieEnvironmentItemAnchorPlacement } from "./IAutoMovieEnvironmentItemAnchorPlacement";
import type { IAutoMovieEnvironmentModule } from "./IAutoMovieEnvironmentModule";

/**
 * An occurrence of a named environment definition, with an optional rigid
 * placement.
 */
export interface IAutoMovieEnvironmentItem {
  /** States what stands here, drawn from this occurrence's seed. */
  use: IAutoMovieEnvironmentModule;

  /**
   * Position in environment-local metres, or attachment to another item or its
   * anchor. It moves no passage, because its two ends place it.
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
