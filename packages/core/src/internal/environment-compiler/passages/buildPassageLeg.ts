import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { buildPolyhedron } from "../../mesh-building/buildPolyhedron";
import type { IPassageLeg } from "./IPassageLeg";

/**
 * The closed solid under one walkable piece, by the faces of `passageSlabFaces`
 * of automovie `aae68a6b2c` (`building-construction`).
 *
 * @param leg The piece.
 * @param width Its width, metres.
 */
export function buildPassageLeg(
  leg: IPassageLeg,
  width: number,
): IAutoMovieMesh {
  const half: number = width / 2;
  const ring = (start: number, end: number): IAutoMovieVector3[] => [
    { x: -half, y: start, z: leg.from },
    { x: -half, y: end, z: leg.to },
    { x: half, y: end, z: leg.to },
    { x: half, y: start, z: leg.from },
  ];
  const top: IAutoMovieVector3[] = ring(leg.fromHeight, leg.toHeight);
  const bottom: IAutoMovieVector3[] = ring(leg.fromBottom, leg.toBottom);
  return buildPolyhedron([
    top,
    [...bottom].reverse(),
    ...top.map((corner, at): IAutoMovieVector3[] => {
      const next: number = (at + 1) % top.length;
      return [corner, bottom[at]!, bottom[next]!, top[next]!];
    }),
  ]);
}
