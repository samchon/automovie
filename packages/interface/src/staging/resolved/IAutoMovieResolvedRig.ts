import type { IAutoMovieRig } from "../../rig/IAutoMovieRig";
import type { IAutoMovieResolvedCoordinate } from "./IAutoMovieResolvedCoordinate";
import type { IAutoMovieResolvedLink } from "./IAutoMovieResolvedLink";
import type { IAutoMovieResolvedSite } from "./IAutoMovieResolvedSite";

/**
 * A rig that was admitted, with numbers in place of names.
 *
 * Lists are in an order in which a parent stands before its children. Numbers
 * count from 0 in these lists, and -1 means none.
 */
export interface IAutoMovieResolvedRig {
  /** The rig as it was declared. */
  readonly rig: IAutoMovieRig;

  /** Digest of the rig without its source positions. */
  readonly digest: string;

  /** The links from the root outward. */
  readonly links: readonly IAutoMovieResolvedLink[];

  /** All coordinates: those of the joints in order of the links, then channels. */
  readonly coordinates: readonly IAutoMovieResolvedCoordinate[];

  /** The sites in the order of the rig. */
  readonly sites: readonly IAutoMovieResolvedSite[];

  /**
   * Its whole mass, kilograms, or `null` when a link or a loose part does not
   * state its own.
   */
  readonly mass: number | null;
}
