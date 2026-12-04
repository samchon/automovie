import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/*
 * The contact geometry returned by a towed ride sample.
 */
export namespace ArchetypeTowedGeometry {
  /**
   * A towed ride read at one second: the trailer's placement, and the contact
   * frames and line ends asked for, without laying every line.
   */
  export interface ITowedSample<Id extends string> {
    /** The trailer root's world placement at that second. */
    readonly placement: IAutoMovieTransform;

    /**
     * One of the trailer's contacts in world space.
     *
     * @param id The contact's id; an id the trailer lacks is refused as the
     *   trailer's own `affordance` refuses it.
     * @returns The contact's world frame.
     */
    frame(id: Id): IAutoMovieTransform;

    /**
     * The last segment of one of the ride's lines, such as the part of a
     * driving line that reaches the driver's hand.
     *
     * @param id The line's id.
     * @returns The segment's two world points in the line's order, or undefined
     *   for an id no line has.
     */
    tail(
      id: string,
    ): readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined;
  }

  /**
   * A towed trailer's ride. Besides the full sample of `at`, it can read just
   * the contacts asked for at any second.
   */
  export interface ITowedRide<
    Id extends string,
    Dimension extends string,
  > extends AutoMovieArchetypeRide.IRide<Id, Dimension> {
    /**
     * The tow at one second, solved once and shared by every contact and line
     * read from it.
     *
     * @param seconds The film second.
     * @returns The sample.
     */
    geometry(seconds: number): ITowedSample<Id>;
  }
}
