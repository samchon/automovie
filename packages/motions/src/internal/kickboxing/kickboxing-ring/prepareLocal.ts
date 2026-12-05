import type { IAutoMovieMotionHumanKickboxingRing, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the reader of a world point in ring-local coordinates.
 */
export function prepareLocal(
  ring: IAutoMovieMotionHumanKickboxingRing.IRing,
): (p: IAutoMovieVector3) => [number, number] {
  const r: number = (ring.yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  return (p: IAutoMovieVector3): [number, number] => {
    const dx: number = p.x - ring.centre.x;
    const dz: number = p.z - ring.centre.z;
    return [dx * c - dz * s, dx * s + dz * c];
  };
}
