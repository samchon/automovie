/** Places, each drawn as a dot of a fixed size on screen. */
export interface IAutoMovieMarkPoints {
  /** Discriminant. */
  type: "points";

  /** Flat xyz in metres, one triple per place. */
  points: number[];
}
