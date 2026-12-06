import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMeshCrossingSnapshot } from "./IMeshCrossingSnapshot";
import { measureMeshCrossings } from "./measureMeshCrossings";
import { prepareMeshCrossingGeometry } from "./prepareMeshCrossingGeometry";

function mesh(...triangles: number[][][]): IAutoMovieMesh {
  return { positions: triangles.flat(2), indices: null, normals: null, uvs: null, skin: null };
}

/** The right triangle with legs of 2 m in y = 0... z = 0. */
const FLOOR: number[][] = [[0, 0, 0], [2, 0, 0], [0, 2, 0]];
/** A vertical triangle whose bottom edge passes below the floor's interior. */
const WALL: number[][] = [[0.5, 0.25, -1], [0.5, 0.75, -1], [0.5, 0.5, 1]];
/** A smaller triangle lying inside the floor's plane and face. */
const PATCH: number[][] = [[0.2, 0.2, 0], [0.6, 0.2, 0], [0.2, 0.6, 0]];

describe("measureMeshCrossings", () => {
  // The resident holds a coplanar patch first, then the floor.
  const resident: IMeshCrossingSnapshot = prepareMeshCrossingGeometry(mesh(PATCH, FLOOR));

  test("reports each first triangle once, preferring a transverse witness", () => {
    // The wall pierces the floor (other 1) and lies across no coplanar patch.
    assert.deepEqual(
      measureMeshCrossings(resident.hierarchy, Infinity, mesh(WALL), undefined, false),
      [{ triangle: 0, other: 1, coplanar: false }],
    );
    // A floor copy overlaps the patch and the floor in their plane only.
    assert.deepEqual(
      measureMeshCrossings(resident.hierarchy, Infinity, mesh(FLOOR), undefined, false),
      [{ triangle: 0, other: 0, coplanar: true }],
    );
  });

  test("lists every pair when asked and stops at the first witness on a decision", () => {
    // A coplanar probe whose corner lies inside the floor and which holds the
    // patch's corner overlaps both; an identical copy of a triangle shares its
    // corners and edges and so overlaps it nowhere strictly.
    const PROBE: number[][] = [[0.1, 0.1, 0], [1.5, 0.1, 0], [0.1, 1.5, 0]];
    assert.deepEqual(
      measureMeshCrossings(resident.hierarchy, Infinity, mesh(PROBE), { allPairs: true }, false),
      [{ triangle: 0, other: 0, coplanar: true }, { triangle: 0, other: 1, coplanar: true }],
    );
    assert.deepEqual(
      measureMeshCrossings(resident.hierarchy, Infinity, mesh(FLOOR), { allPairs: true }, false),
      [{ triangle: 0, other: 0, coplanar: true }],
    );
    assert.equal(measureMeshCrossings(resident.hierarchy, Infinity, mesh(FLOOR, WALL), undefined, true).length, 1);
  });

  test("lets the classifier refuse a transverse point and finds nothing apart", () => {
    assert.deepEqual(
      measureMeshCrossings(resident.hierarchy, Infinity, mesh(WALL), { acceptTransversePoint: () => false }, false),
      [],
    );
    const above: number[][] = FLOOR.map(([x, y]) => [x!, y!, 3]);
    assert.deepEqual(measureMeshCrossings(resident.hierarchy, Infinity, mesh(above), undefined, false), []);
    assert.deepEqual(measureMeshCrossings(undefined, Infinity, mesh(WALL), undefined, false), []);
  });

  test("refuses an interior tolerance outside [0, 0.5)", () => {
    for (const interiorTolerance of [-0.1, 0.5])
      assert.throws(
        () => measureMeshCrossings(resident.hierarchy, Infinity, mesh(WALL), { interiorTolerance }, false),
        /\[0, 0\.5\) value/,
      );
  });
});
