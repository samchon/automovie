import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSkinMesh } from "./IModelSkinMesh";
import { coverModelSolids } from "./coverModelSolids";
import type { ModelSegment } from "./joinModelBars";

/** The corners of a box between two opposite corners. */
function box(low: number, high: number): IAutoMovieVector3[] {
  return [low, high].flatMap((x) =>
    [0, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z }))),
  );
}

function upright(x: number): ModelSegment {
  return [
    { x, y: 0.2, z: 0 },
    { x, y: 0.8, z: 0 },
  ];
}

function cover(
  corners: readonly IAutoMovieVector3[],
  bones: Parameters<typeof coverModelSolids>[2],
): IModelSkinMesh {
  const mesh: IModelSkinMesh = {
    positions: [],
    normals: [],
    indices: [],
    influences: [],
  };
  coverModelSolids(mesh, corners, bones);
  return mesh;
}

describe("coverModelSolids", () => {
  const pair: IAutoMovieVector3[] = [...box(-1, 0), ...box(0, 1)];

  test("draws one hull without the faces between the solids", () => {
    const mesh: IModelSkinMesh = cover(pair, [
      { part: "left", axis: upright(-0.5) },
      { part: "right", axis: upright(0.5) },
    ]);
    let volume: number = 0;
    for (let t: number = 0; t < mesh.indices.length; t += 3) {
      const [a, b, c] = mesh.indices
        .slice(t, t + 3)
        .map((i) => mesh.positions.slice(3 * i, 3 * i + 3));
      volume +=
        (a![0]! * (b![1]! * c![2]! - b![2]! * c![1]!) +
          a![1]! * (b![2]! * c![0]! - b![0]! * c![2]!) +
          a![2]! * (b![0]! * c![1]! - b![1]! * c![0]!)) /
        6;
    }
    assert.ok(nclose(volume, 4));
    // Nothing is drawn on the plane the two boxes share.
    for (let i: number = 0; i < mesh.positions.length; i += 3)
      assert.ok(nclose(Math.abs(mesh.positions[i]!), 1));
  });

  test("follows the nearer bone more and one place by one weight", () => {
    const mesh: IModelSkinMesh = cover(pair, [
      { part: "left", axis: upright(-0.5) },
      { part: "right", axis: upright(0.5) },
    ]);
    const places: Map<string, number> = new Map();
    for (const [i, influences] of mesh.influences.entries()) {
      const hold: number =
        influences.find(({ part }) => part === "left")?.weight ?? 0;
      assert.ok(
        nclose(
          influences.reduce((sum, { weight }) => sum + weight, 0),
          1,
        ),
      );
      assert.equal(hold > 0.5, mesh.positions[3 * i]! < 0);
      const place: string = mesh.positions.slice(3 * i, 3 * i + 3).join();
      assert.ok(nclose(places.get(place) ?? hold, hold), "the cover stays whole");
      places.set(place, hold);
    }
  });

  test("refuses flat corners and bones outside the surface", () => {
    assert.throws(() =>
      cover(
        [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 1, z: 0 },
        ],
        [{ part: "left", axis: upright(0) }],
      ),
    );
    assert.throws(() => cover(pair, [{ part: "left", axis: upright(9) }]));
  });
});
