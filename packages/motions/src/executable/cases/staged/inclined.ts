import type { IAutoMovieVector3 } from "@automovie/interface";

/** The direction that turns by some degrees from one direction toward another one square to it. */
export function inclined(from: IAutoMovieVector3, toward: IAutoMovieVector3, degrees: number): IAutoMovieVector3 {
  const angle: number = (degrees * Math.PI) / 180;
  const [near, far]: readonly [number, number] = [Math.cos(angle), Math.sin(angle)];
  return { x: near * from.x + far * toward.x, y: near * from.y + far * toward.y, z: near * from.z + far * toward.z };
}
