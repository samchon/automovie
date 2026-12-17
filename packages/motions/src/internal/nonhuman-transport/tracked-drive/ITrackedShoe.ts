import type { IAutoMovieTransform } from "@automovie/interface";

/** A prepared track shoe: the writer of its three joint travels. */
export interface ITrackedShoe<Link extends string> {
  /**
   * Write the shoe's two slides and its hinge for its frame on the belt.
   *
   * @param sample The shoe's frame on the belt, in the chassis frame.
   * @param travels The pose's travels, written in place.
   */
  write(
    sample: IAutoMovieTransform,
    travels: Partial<Record<Link, number>>,
  ): void;
}
