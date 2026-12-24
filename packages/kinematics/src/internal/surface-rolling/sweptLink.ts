import type { IPlaceState } from "../least-work/IPlaceState";

/** Read one link of a sweep, or of a body in a sample, that was asked with velocities. */
export function sweptLink(
  {
    frames,
    velocities,
  }: {
    readonly frames: Float64Array;
    readonly velocities: Float64Array | null;
  },
  link: number,
): IPlaceState {
  const [x, y, z, qx, qy, qz, qw] = frames.subarray(7 * link, 7 * link + 7);
  const [vx, vy, vz, wx, wy, wz] = velocities!.subarray(6 * link, 6 * link + 6);
  return {
    at: {
      position: { x: x!, y: y!, z: z! },
      rotation: { x: qx!, y: qy!, z: qz!, w: qw! },
    },
    velocity: {
      linear: { x: vx!, y: vy!, z: vz! },
      angular: { x: wx!, y: wy!, z: wz! },
    },
  };
}
