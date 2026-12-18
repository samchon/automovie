import type { IAutoMovieVehicleOar } from "./IAutoMovieVehicleOar";

/** One rower's place in a hull: the oars they hold and the seat they slide on. */
export interface IAutoMovieVehicleRower<Link extends string = string> {
  /**
   * Their oars. Of a pair whose handles overlap, the one with the higher `lock`
   * passes over the other.
   *
   * @minItems 1
   */
  oars: readonly IAutoMovieVehicleOar<Link>[];

  /**
   * The prismatic link of their sliding seat, 0 at the catch and its greatest
   * value with the legs straight. A fixed seat when absent.
   */
  slide?: Link;
}
