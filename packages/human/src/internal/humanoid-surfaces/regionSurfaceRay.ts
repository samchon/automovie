import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Centre each dorsal support halfway from spine to lateral rim. */
export function regionSurfaceRay(
  site: string,
  origin: Point,
  direction: Point,
  exit: (origin: Point, direction: Point) => Point,
): { origin: Point; direction: Point } {
  if (site !== "backLeft" && site !== "backRight") return { origin, direction };
  const rim = exit(origin, { x: Math.sign(direction.x), y: 0, z: 0 });
  return {
    origin: V.prepareLerp(origin, rim)(0.5),
    direction: { x: 0, y: 0, z: -1 },
  };
}

type Point = IAutoMovieVector3;
