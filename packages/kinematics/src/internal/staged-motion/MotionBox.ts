import type { IAutoMovieVector3 } from "@automovie/interface";

/** What some solids do not leave and do not exceed, widened by each of them in turn. */
export class MotionBox {
  /** The least corner, metres. */
  public readonly least: Float64Array = new Float64Array(3).fill(Infinity);

  /** The greatest corner, metres. */
  public readonly most: Float64Array = new Float64Array(3).fill(-Infinity);

  /** The greatest speed, metres per second. */
  public speed: number = 0;

  /** The greatest turning speed, radians per second. */
  public turn: number = 0;

  /** The greatest acceleration, metres per second squared. */
  public acceleration: number = 0;

  /** The greatest change of the turning velocity, radians per second squared. */
  public spin: number = 0;

  /** The most that all jumps together change the velocity of one point, metres per second. */
  public leap: number = 0;

  /** Widen it so that it holds another one. */
  public join(
    { least, most, ...rates }: Pick<MotionBox, "least" | "most"> & Partial<Pick<MotionBox, "speed" | "turn" | "acceleration" | "spin" | "leap">>,
  ): void {
    for (let axis: number = 0; axis < 3; ++axis) {
      this.least[axis] = Math.min(this.least[axis]!, least[axis]!);
      this.most[axis] = Math.max(this.most[axis]!, most[axis]!);
    }
    for (
      const name of
      ["speed", "turn", "acceleration", "spin", "leap"] as const
    )
      this[name] =
      Math.max(this[name], rates[name] ?? 0);
  }

  /** One of its corners as a vector. */
  public corner(name: "least" | "most"): IAutoMovieVector3 {
    const corner: Float64Array = this[name];
    return { x: corner[0]!, y: corner[1]!, z: corner[2]! };
  }
}
