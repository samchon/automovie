import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";
import { DEG2RAD } from "./DEG2RAD";

/**
 * Build the right-handed rotation about an axis of a known length above 0.
 *
 * @param axis The axis, scaled so that its squares are representable.
 * @param length Its length.
 * @param degrees The angle, degrees.
 */
export function turnAboutScaledAxis(
  { x, y, z }: IAutoMovieVector3,
  length: number,
  degrees: number,
): IAutoMovieQuaternion {
  const half: number = (degrees * DEG2RAD) / 2;
  const s: number = sinBinary64(half) / length;
  return { x: x * s, y: y * s, z: z * s, w: cosBinary64(half) };
}
