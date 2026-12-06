import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The +Z forward direction at a heading in degrees about world +Y.
 */
export function heading(degrees: number): IAutoMovieVector3 {
  const yaw: number = (degrees * Math.PI) / 180;
  return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
}
