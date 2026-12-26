import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import { width } from "./width";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

/**
 * Read a relief's displacement direction at a phase and its phase partials.
 *
 * Without a turn direction the axis is constant.
 */
export function direction(
  relief: IAutoMovieLoftRelief,
  t: number,
): [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const a: AutoMovieVector3Tuple = relief.axis;
  if (relief.turn === undefined) return [a, [0, 0, 0], [0, 0, 0]];
  const b: AutoMovieVector3Tuple = relief.turn;
  const x: number = t - (relief.phases.start + width(relief) / 2);
  const c: number = cosBinary64(x);
  const s: number = sinBinary64(x);
  const e: AutoMovieVector3Tuple = [
    c * a[0] + s * b[0],
    c * a[1] + s * b[1],
    c * a[2] + s * b[2],
  ];
  return [
    e,
    [c * b[0] - s * a[0], c * b[1] - s * a[1], c * b[2] - s * a[2]],
    [-e[0], -e[1], -e[2]],
  ];
}
