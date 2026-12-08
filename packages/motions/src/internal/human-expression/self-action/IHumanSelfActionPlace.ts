import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A place a raised hand takes by its own shoulder, and its attitude there. */
export interface IHumanSelfActionPlace {
  /**
   * The hand's place from its own shoulder, in arm lengths: `x` outward,
   * `y` up, `z` forward. `eye` raises it to the eyes' height.
   */
  share: {
    x: number;
    y: number | "eye";
    z: number;
  };

  /** How far outside the shoulder joint, in half shoulder widths. */
  outside: number;

  /**
   * The right hand's turn in the shoulder's frame; the left hand takes its
   * mirror.
   */
  rotation: IAutoMovieQuaternion;
}
