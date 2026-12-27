import type {
  IAutoMoviePartFrame,
  IAutoMovieTransform,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";

/**
 * Convert a tuple-encoded right-handed part frame into a rigid transform.
 *
 * Rejects non-unit quaternions outside `UNIT_TOLERANCE` and normalizes admissible
 * unit-length quaternions that deviate beyond `weldDistance(1)`.
 */
export function partFrameToTransform(
  frame: IAutoMoviePartFrame,
  label: string = "frame",
): IAutoMovieTransform {
  const [tx, ty, tz]: readonly [number, number, number] = frame.xyz;
  const [qx, qy, qz, qw]: readonly [number, number, number, number] = frame.xyzw;
  const norm: number = hypotBinary64(qx, qy, qz, qw);
  // Quaternion length computation can overflow binary64 on huge components.
  const off: number = Math.abs(norm - 1);
  if (norm > 0 && norm !== Infinity && off <= UNIT_TOLERANCE) {
    const scale: number = off <= weldDistance(1) ? 1 : 1 / norm;
    return {
      translation: { x: tx, y: ty, z: tz },
      rotation: {
        x: qx * scale,
        y: qy * scale,
        z: qz * scale,
        w: qw * scale,
      },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  throw new RangeError(
    `Expected a unit quaternion on ${label} (length ${norm}, tolerance ${UNIT_TOLERANCE}).`,
  );
}
