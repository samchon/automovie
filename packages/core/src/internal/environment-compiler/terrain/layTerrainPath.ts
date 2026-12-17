import type {
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CLIP_EPSILON } from "../../primitive-meshing/CLIP_EPSILON";
import type { ITerrainPathPiece } from "./ITerrainPathPiece";
import type { ITerrainPathRun } from "./ITerrainPathRun";

/**
 * Lay a path's legs and the landings between them.
 *
 * Legs are level across and climb evenly between the landings. Each bend is a
 * level landing whose borders meet in a mitre, `ClipperOffset::DoMiter` of
 * Clipper2 `4be4655694` (`CPP/Clipper2Lib/src/clipper.offset.cpp`, Boost), and
 * which begins where the inner borders meet, so no leg is cut at a slant and the
 * height has no step. OpenRCT2 `9bbd50e3e5` (`src/openrct2/world/Footpath.cpp`)
 * likewise lets a path turn on level pieces alone.
 *
 * @param run The centre line. Its landings leave a length of every leg.
 * @param half Half of the width, metres.
 */
export function layTerrainPath(
  run: ITerrainPathRun,
  half: number,
): ITerrainPathPiece[] {
  const { points, directions, lengths, turns } = run;
  const pieces: ITerrainPathPiece[] = [];
  const place = (
    at: number,
    direction: IAutoMoviePlanarPoint,
    along: number,
    left: number,
  ): IAutoMoviePlanarPoint => ({
    x: points[at]!.x + direction.x * along - direction.y * left,
    y: points[at]!.z + direction.y * along + direction.x * left,
  });
  directions.forEach((direction: IAutoMoviePlanarPoint, leg: number): void => {
    const from: IAutoMovieVector3 = points[leg]!;
    const start: number = half * Math.abs(turns[leg]!);
    const end: number = half * Math.abs(turns[leg + 1]!);
    const slope: number =
      (points[leg + 1]!.y - from.y) / (lengths[leg]! - start - end);
    const slopeX: number = slope * direction.x;
    const slopeZ: number = slope * direction.y;
    pieces.push({
      leg,
      polygon: [
        place(leg, direction, start, -half),
        place(leg + 1, direction, -end, -half),
        place(leg + 1, direction, -end, half),
        place(leg, direction, start, half),
      ],
      height: {
        kind: "plane",
        originHeight:
          from.y - slope * start - slopeX * from.x - slopeZ * from.z,
        slopeX,
        slopeZ,
      },
    });
    const next: IAutoMoviePlanarPoint | undefined = directions[leg + 1];
    if (next === undefined || end <= CLIP_EPSILON) return;
    const at: number = leg + 1;
    const inner: number = half * Math.sign(turns[at]!);
    const landing: IAutoMoviePlanarPoint[] = [
      place(at, direction, -end, inner),
      place(at, direction, -end, -inner),
      place(at, direction, end, -inner),
      place(at, next, end, -inner),
    ];
    pieces.push({
      leg: null,
      polygon: inner > 0 ? landing : landing.reverse(),
      height: level(points[at]!.y),
    });
  });
  return pieces;
}

function level(height: number): IAutoMovieHeightRule.IPlane {
  return { kind: "plane", originHeight: height, slopeX: 0, slopeZ: 0 } satisfies
    IAutoMovieHeightRule.IPlane;
}
