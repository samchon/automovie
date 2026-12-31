import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";

/**
 * Blend frames by weight into one frame: the dual quaternion linear blend
 * divided by the length of its rotation, each rotation first turned to the
 * side of the heaviest frame's. Skinning blends the joints of a vertex so.
 *
 * Reference: L. Kavan, S. Collins, J. Zara and C. O'Sullivan, "Geometric
 * skinning with approximate dual quaternion blending", ACM TOG 27(4), 2008.
 *
 * @param frames The frames, at least one.
 * @param weights One weight for each frame, at least 0 and not all 0. Only
 *   their ratio counts.
 * @returns The blended frame.
 */
export function blend(
  frames: readonly IAutoMovieRigidTransform[],
  weights: readonly number[],
): IAutoMovieRigidTransform {
  let heaviest: number = 0;
  for (let i: number = 1; i < frames.length; ++i)
    if (weights[i]! > weights[heaviest]!) heaviest = i;
  const side: IAutoMovieQuaternion = frames[heaviest]!.rotation;
  const maximum: number = weights[heaviest]!;
  let rx: number = 0;
  let ry: number = 0;
  let rz: number = 0;
  let rw: number = 0;
  let dx: number = 0;
  let dy: number = 0;
  let dz: number = 0;
  let dw: number = 0;
  for (let i: number = 0; i < frames.length; ++i) {
    const share: number = weights[i]! / maximum;
    if (share === 0) continue;
    const { rotation: q, position: t }: IAutoMovieRigidTransform = frames[i]!;
    const dot: number = q.x * side.x +
      q.y * side.y +
      q.z * side.z +
      q.w * side.w;
    const w: number = dot < 0 ? -share : share;
    rx += w * q.x;
    ry += w * q.y;
    rz += w * q.z;
    rw += w * q.w;
    // The dual part of x -> R x + t is (t, 0) q / 2. The half goes into the
    // reading of the position below.
    dx += w * (t.x * q.w + t.y * q.z - t.z * q.y);
    dy += w * (-t.x * q.z + t.y * q.w + t.z * q.x);
    dz += w * (t.x * q.y - t.y * q.x + t.z * q.w);
    dw += w * (-t.x * q.x - t.y * q.y - t.z * q.z);
  }
  const length: number = hypotBinary64(rx, ry, rz, rw);
  const square: number = length * length;
  const position: IAutoMovieVector3 = {
    x: (rw * dx - dw * rx + ry * dz - rz * dy) / square,
    y: (rw * dy - dw * ry + rz * dx - rx * dz) / square,
    z: (rw * dz - dw * rz + rx * dy - ry * dx) / square,
  };
  return {
    position,
    rotation: { x: rx / length, y: ry / length, z: rz / length, w: rw / length },
  };
}
