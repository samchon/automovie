import type { IAutoMovieVector3 } from "@automovie/interface";

export function spinPhysicalStanceSwing(
  momentum: IAutoMovieVector3,
  omega: number,
  mass: number,
  gravity: number,
): IAutoMovieVector3 {
  const scale: number = omega / (mass * gravity);
  return { x: -momentum.z * scale, y: 0, z: momentum.x * scale };
}
