/** A turn of one eye to one side. */
export interface IHumanGazeChannel {
  /** The channel, with the side of its eye. */
  readonly name: string;

  readonly axis: "flexion" | "twist";

  /** The signed turn at the full channel, degrees. */
  readonly angle: number;
}
