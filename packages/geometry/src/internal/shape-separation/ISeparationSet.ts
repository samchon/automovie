import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { ISeparation } from "./ISeparation";
import type { ISeparationHalfSpace } from "./ISeparationHalfSpace";

/** The separations of a fixed list of pairs of parts, over any placement. */
export interface ISeparationSet {
  /** The pairs. A pair keeps its index for the life of the set. */
  readonly pairs: readonly ISeparationSet.IPair[];
  /**
   * List the pairs closer than their gap plus a band, in the order of `pairs`.
   *
   * @param placements One array a body: seven numbers a bone, the world place
   *   and then the quaternion.
   * @param band Metres, one for all or one for each pair.
   * @param excludes Leaves a pair out of this call, such as a declared contact.
   */
  near(
    placements: readonly Float64Array[],
    band: number | Float64Array,
    excludes?: (pair: ISeparationSet.IPair) => boolean,
  ): number[];
  /** Read one pair, however far apart it is. */
  read(
    pair: number,
    placements: readonly Float64Array[],
    out: ISeparation,
  ): void;
}

/** Companion types of {@link ISeparationSet}. */
export namespace ISeparationSet {
  export interface IProps {
    /** A person, a prop or a floor each. The order is that of the placements. */
    readonly bodies: readonly IBody[];
    /** The least separation a pair must keep, metres, or null to leave it out. */
    gap(first: IPart, second: IPart): number | null;
  }

  export interface IBody {
    /** Order of the bones in a placement array. */
    readonly bones: readonly string[];
    readonly segments: readonly {
      readonly bone: string;
      readonly shapes: readonly (IAutoMoviePhysicalShape | ISeparationHalfSpace)[];
    }[];
    /** Neighbours across a joint overlap by construction and make no pair. */
    readonly joints?: readonly { readonly parent: string; readonly child: string }[];
    /** Further pairs of its bones that make no pair, because they overlap anyway. */
    readonly collisionExclusions?: readonly { readonly a: string; readonly b: string }[];
  }

  export interface IPart {
    /** Index of the body. */
    readonly body: number;
    readonly bone: string;
    /** Place of the bone in its body's placement. */
    readonly index: number;
    /** The part's farthest point from its bone's origin, metres. */
    readonly reach: number;
  }

  export interface IPair {
    readonly first: IPart;
    readonly second: IPart;
    readonly gap: number;
  }
}
