import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose } from "@automovie/config";
import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import type { ITerrainPathPiece } from "./ITerrainPathPiece";
import { layTerrainPath } from "./layTerrainPath";
import { traceTerrainPath } from "./traceTerrainPath";

describe("layTerrainPath", (): void => {
  it("covers a mitred band once, whichever way it turns", (): void => {
    for (const side of [1, -1])
      for (const turn of [0.3, 1, Math.PI / 2, 2.2]) {
        const pieces: ITerrainPathPiece[] = layTerrainPath(
          traceTerrainPath([
            { x: 3, y: 0, z: 2 },
            { x: 13, y: 0, z: 2 },
            {
              x: 13 + 10 * Math.cos(turn),
              y: 0,
              z: 2 + side * 10 * Math.sin(turn),
            },
          ]),
          1.5,
        );
        assert.deepEqual(
          pieces.map(({ leg }): number | null => leg),
          [0, null, 1],
        );
        const areas: number[] = pieces.map(({ polygon }): number =>
          measurePlanarArea(polygon),
        );
        for (const area of areas) assert.ok(area > 0);
        // The mitre adds outside what the two borders lose inside.
        assert.ok(nclose(areas.reduce((a, b): number => a + b), 2 * 10 * 3, 1e-9));
      }
  });

  it("climbs evenly between level landings without a step", (): void => {
    const points: IAutoMovieVector3[] = [
      { x: 0, y: 1, z: 0 },
      { x: 10, y: 3, z: 0 },
      { x: 10, y: 2, z: 12 },
      { x: 20, y: 2, z: 20 },
    ];
    const pieces: ITerrainPathPiece[] = layTerrainPath(
      traceTerrainPath(points),
      2,
    );
    const [first, landing] = pieces;
    assert.ok(nclose(read(first!, { x: 0, y: 1 }), 1, 1e-12));
    // The quarter turn's landing begins 2 m before the bend.
    assert.ok(nclose(read(first!, { x: 8, y: -2 }), 3, 1e-12));
    assert.ok(nclose(read(landing!, { x: 11, y: 1 }), 3, 1e-12));
    pieces.slice(1).forEach((piece, i): void => {
      const shared: IAutoMoviePlanarPoint[] = piece.polygon.filter((corner) =>
        pieces[i]!.polygon.some(
          (other): boolean =>
            Math.hypot(other.x - corner.x, other.y - corner.y) < 1e-12,
        ),
      );
      assert.equal(shared.length, 2);
      for (const corner of shared)
        assert.ok(nclose(read(piece, corner), read(pieces[i]!, corner), 1e-12));
    });
  });

  it("needs no landing where the way goes straight on", (): void => {
    const pieces: ITerrainPathPiece[] = layTerrainPath(
      traceTerrainPath([
        { x: 0, y: 0, z: 0 },
        { x: 0.1, y: 0, z: 0.3 },
        { x: 0.3, y: 1, z: 0.9 },
      ]),
      5,
    );
    assert.deepEqual(
      pieces.map(({ leg }): number | null => leg),
      [0, 1],
    );
  });
});

function read(
  { height }: ITerrainPathPiece,
  point: IAutoMoviePlanarPoint,
): number {
  return (
    height.originHeight + height.slopeX * point.x + height.slopeZ * point.y
  );
}
