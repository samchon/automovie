import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The turn and the limits of one ball joint, read from the coordinates of a pose. */
export interface IPartBall {
  /**
   * The turn of the link from its place at zero, by the twist and then the swing.
   *
   * @param read Gives the value of a coordinate by its key.
   */
  readonly turn: (read: (key: string) => number) => IAutoMovieQuaternion;

  /** The limits that the coordinates exceed at a pose, empty when the ball admits it. */
  readonly exceed: (read: (key: string) => number) => readonly IPartBall.IExcess[];
}

export namespace IPartBall {
  /** One exceeded limit. */
  export interface IExcess {
    /** The coordinate, or `swing` where `x` and `y` together pass the border. */
    readonly of: "x" | "y" | "twist" | "swing";

    /** Its value in degrees, for a swing the angle from the pole of the border. */
    readonly value: number;

    /** Least value at this pose, degrees. */
    readonly least: number;

    /** Greatest value at this pose, degrees. */
    readonly most: number;
  }
}
