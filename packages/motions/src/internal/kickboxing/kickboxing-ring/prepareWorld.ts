import type { IAutoMovieMotionHumanKickboxingRing, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the reader of a ring-local point in world metres.
 */
export function prepareWorld(
  ring: IAutoMovieMotionHumanKickboxingRing.IRing,
): (x: number, z: number) => IAutoMovieVector3 {
  const r: number = (ring.yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  return (x: number, z: number): IAutoMovieVector3 => ({
    x: ring.centre.x + x * c + z * s,
    y: ring.centre.y,
    z: ring.centre.z - x * s + z * c,
  });
}
