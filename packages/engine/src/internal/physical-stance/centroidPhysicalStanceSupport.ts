import type { IAutoMovieVector3 } from "@automovie/interface";

export function centroidPhysicalStanceSupport(
  polygon: readonly IAutoMovieVector3[],
  floor: number,
): IAutoMovieVector3 {
  let area: number = 0;
  let x: number = 0;
  let z: number = 0;
  polygon.forEach((a: IAutoMovieVector3, i: number): void => {
    const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
    const cross: number = a.x * b.z - b.x * a.z;
    area += cross;
    x += (a.x + b.x) * cross;
    z += (a.z + b.z) * cross;
  });
  if (Math.abs(area) > 1e-12)
    return { x: x / (3 * area), y: floor, z: z / (3 * area) };
  const n: number = Math.max(1, polygon.length);
  return {
    x: polygon.reduce((sum, p) => sum + p.x, 0) / n,
    y: floor,
    z: polygon.reduce((sum, p) => sum + p.z, 0) / n,
  };
}
