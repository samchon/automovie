import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { UP } from "../../reference-frames/UP";

/** Whether a body turned so lies: its long axis is nearer the floor than upright. */
export function isLyingTurn(rotation: IAutoMovieQuaternion): boolean {
  return (
    Math.abs(AutoMovieCoreQuaternion.rotateVectorY(rotation, UP)) <
    Math.SQRT1_2
  );
}
