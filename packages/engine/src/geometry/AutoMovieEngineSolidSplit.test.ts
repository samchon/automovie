import type {
  IAutoMovieMesh,
  IAutoMovieMeshPiece,
  IAutoMovieMeshTopology,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineGeometry, AutoMovieEnginePlanarRegion, AutoMovieEngineSolidSplit } from "../index";

describe("AutoMovieEngineSolidSplit", () => {
  const horizontal: AutoMovieEngineSolidSplit.IPlane = {
    origin: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 0, z: 1 },
  };
  const atHeight = (z: number): AutoMovieEngineSolidSplit.IPlane => ({ ...horizontal, origin: { x: 0, y: 0, z } });

  test("caps both halves of a bored prism with opposite winding and an open bore", (): void => {
    const { negative, positive }: AutoMovieEngineSolidSplit.ISplit = AutoMovieEngineSolidSplit.splitByPlane(
      boredPrism(),
      horizontal,
    );
    assert(negative);
    assert(positive);

    // The annular section is (4 * 4) - (2 * 2) square metres.
    assertMesh(negative, 12, 1);
    assertMesh(positive, 12, 1);
    assert(Math.abs(capArea(negative) - 12) < 1e-12);
    assert(Math.abs(capArea(positive) + 12) < 1e-12);
    const below = AutoMovieEngineGeometry.createMeshWindingQuery(negative);
    const above = AutoMovieEngineGeometry.createMeshWindingQuery(positive);
    assert.equal(below([0, 0, -0.5]).inside, false);
    assert.equal(above([0, 0, 0.5]).inside, false);
    assert.equal(below([1.5, 0, -0.5]).inside, true);
    assert.equal(above([1.5, 0, 0.5]).inside, true);
  });

  test("replays the cut deterministically and owns both halves' buffers", (): void => {
    const prism: IAutoMovieMesh = boredPrism();
    const split: AutoMovieEngineSolidSplit.ISplit = AutoMovieEngineSolidSplit.splitByPlane(prism, horizontal);
    assert.deepEqual(AutoMovieEngineSolidSplit.splitByPlane(prism, horizontal), split);
    assert(split.negative);
    assert(split.positive);
    const source: number[] = [...prism.positions];
    const other: number[] = [...split.positive.positions];
    split.negative.positions[0] = 9;
    assert.deepEqual(prism.positions, source);
    assert.deepEqual(split.positive.positions, other);
  });

  test("keeps the two disconnected arms on the same side of a U-shaped cut", (): void => {
    const boundary: readonly [number, number][] = [
      [-2, -2], [2, -2], [2, 2], [1, 2],
      [1, -1], [-1, -1], [-1, 2], [-2, 2],
    ];
    const channel: IAutoMovieMesh = AutoMovieEnginePlanarRegion.extrude({
      outer: boundary.map(([x, y]): IAutoMoviePlanarPoint => ({ x, y })),
      depth: 2,
    });
    const { negative, positive }: AutoMovieEngineSolidSplit.ISplit = AutoMovieEngineSolidSplit.splitByPlane(channel, {
      ...horizontal,
      normal: { x: 0, y: 1, z: 0 },
    });
    assert(negative);
    assert(positive);
    // The lower area is 8 minus 2, and each of the two upper arms has area 2.
    assertMesh(negative, 12, 1);
    assertMesh(positive, 8, 2);
  });

  test("refuses a plane on a source vertex and returns null on an empty side", (): void => {
    const prism: IAutoMovieMesh = boredPrism();
    assert.throws(
      (): AutoMovieEngineSolidSplit.ISplit => AutoMovieEngineSolidSplit.splitByPlane(prism, atHeight(1)),
      /touches a source vertex/,
    );
    const { negative, positive }: AutoMovieEngineSolidSplit.ISplit = AutoMovieEngineSolidSplit.splitByPlane(
      prism,
      atHeight(2),
    );
    assert.equal(positive, null);
    assert(negative);
    assertMesh(negative, 24, 1);
  });
});

/* A 4 m square prism, 2 m deep, bored through by a 2 m square hole. */
function boredPrism(): IAutoMovieMesh {
  return AutoMovieEnginePlanarRegion.extrude({ outer: square(2), holes: [square(1)], depth: 2 });
}

function square(radius: number): IAutoMoviePlanarPoint[] {
  return [
    { x: -radius, y: -radius },
    { x: radius, y: -radius },
    { x: radius, y: radius },
    { x: -radius, y: radius },
  ];
}

/* Require a watertight, nondegenerate mesh of this volume in this many manifold, wound pieces. */
function assertMesh(mesh: IAutoMovieMesh, volume: number, count: number): void {
  const topology: IAutoMovieMeshTopology = AutoMovieEngineGeometry.inspectMeshTopology(mesh);
  assert.equal(topology.watertight, true);
  assert.equal(topology.degenerate, 0);
  assert(Math.abs(topology.volume - volume) < 1e-12);
  const pieces: IAutoMovieMeshPiece[] = AutoMovieEngineGeometry.measureMeshPieces(mesh);
  assert.equal(pieces.length, count);
  for (const piece of pieces) {
    assert.equal(piece.manifold, true);
    assert.equal(piece.consistentlyWound, true);
  }
}

/* Signed area of the triangles lying on z = 0, positive when they face +z. */
function capArea(mesh: IAutoMovieMesh): number {
  const triangles: number[] = mesh.indices!;
  const xyz: number[] = mesh.positions;
  let doubled: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const a: number = triangles[first]! * 3;
    const b: number = triangles[first + 1]! * 3;
    const c: number = triangles[first + 2]! * 3;
    if (xyz[a + 2] !== 0 || xyz[b + 2] !== 0 || xyz[c + 2] !== 0) continue;
    doubled += (xyz[b]! - xyz[a]!) * (xyz[c + 1]! - xyz[a + 1]!) - (xyz[b + 1]! - xyz[a + 1]!) * (xyz[c]! - xyz[a]!);
  }
  return doubled / 2;
}
