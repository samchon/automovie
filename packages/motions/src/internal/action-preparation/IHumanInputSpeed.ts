/**
 * The greatest speed of a live input, as its caller knows it.
 */
export interface IHumanInputSpeed {
  /** The input's name. */
  input: string;

  /** Its origin's speed, metres per second. */
  place: number;

  /** Its turn, radians per second. */
  turn: number;
}
