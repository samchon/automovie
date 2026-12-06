import { AutoMovieEngineGeometry as Geometry } from "@automovie/engine";
import type { IAutoMovieMesh, IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

import { closestTriangleDistanceSquaredOracle } from "../../../../tooling/test-runner/src/support/engine/closestTriangleDistanceSquaredOracle";
import { createSignedVoxelUnion } from "../../../../tooling/test-runner/src/support/engine/createSignedVoxelUnion";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("signed mesh witnesses", () => {
  test("distinguishes face, edge, vertex and surface witnesses", () => {
    const mesh = octahedron();
    const read = Geometry.createSignedMeshQuery(mesh);
    const normalScale = Math.sqrt(3);
    const face = [1 / 3, 1 / 3, 1 / 3];
    const cases: [number[], number[], number, IAutoMovieSignedMeshQueryHit["feature"]][] = [
      [[0.5, 0.5, 0.5], face, 0.5 / normalScale, "face"],
      [[0.2, 0.2, 0.2], face, -0.4 / normalScale, "face"],
      [[0.7, 0.7, 0], [0.5, 0.5, 0], Math.sqrt(0.08), "edge"],
      [[2, 0, 0], [1, 0, 0], 1, "vertex"],
    ];
    for (const [sample, expected, signed, feature] of cases) {
      const hit = read(sample);
      assert.equal(hit.feature, feature);
      hit.point.forEach((value, index) => near(value, expected[index]!));
      near(hit.signedDistance, signed);
      near(hit.distance, Math.abs(signed));
      near(Math.hypot(...hit.normal), 1);
    }
    near(read([0.25, 0.25, 0.5]).distance, 0);
    const hit = read([2, 0, 0]);
    hit.point.fill(-200);
    hit.normal.fill(0);
    mesh.positions.fill(400);
    mesh.indices!.fill(0);
    const repeated = read([2, 0, 0]);
    near(repeated.signedDistance, 1);
    near(repeated.point[0]!, 1);
    near(Math.hypot(...repeated.normal), 1);
  });

  test("computes distance for each barycentric region of a single open triangle", () => {
    const read = Geometry.createSignedMeshQuery(
      indexed([0, 0, 0, 2, 0, 0, 0, 2, 0], [0, 1, 2]),
      { boundary: "open" },
    );
    for (const [point, squaredDistance] of [
      [[-1, -1, 1], 3], [[3, -1, 1], 3], [[-1, 3, 1], 3],
      [[1, -1, 1], 2], [[-1, 1, 1], 2], [[2, 2, 1], 3],
      [[0.5, 0.5, 1], 1], [[0.5, 0.5, 0], 0],
    ] satisfies [number[], number][]) {
      near(read(point).distance ** 2, squaredDistance);
    }
  });

  test("assigns a concave crease an inward sign and a missing notch an outward sign", () => {
    const read = Geometry.createSignedMeshQuery(notchedPrism());
    const inside = read([0.9, 0.9, 0.5]);
    assert.equal(inside.feature, "edge");
    near(inside.signedDistance, -Math.sqrt(0.02));
    near(read([1.1, 1.1, 0.5]).signedDistance, 0.1);
    const reversed = octahedron();
    const indices = reversed.indices!;
    for (let i = 0; i < indices.length; i += 3)
      [indices[i], indices[i + 1]] = [indices[i + 1]!, indices[i]!];
    near(Geometry.createSignedMeshQuery(reversed)([2, 0, 0]).signedDistance, -1);
  });

  test("searches separate component bounds and resolves equal-distance ties by original ordinal", () => {
    const read = Geometry.createSignedMeshQuery(pairOfOctahedra(3, true));
    for (const [x, distance, witness] of [
      [-2, 1, -1], [5, 1, 4], [1.5, 0.5, 2], [1.25, 0.25, 1], [1.75, 0.25, 2],
    ] as const) {
      const hit = read([x, 0, 0]);
      near(hit.signedDistance, distance);
      near(hit.point[0]!, witness);
    }
    near(read([0, 0, 0]).signedDistance, -1 / Math.sqrt(3));
    near(read([3, 0, 0]).signedDistance, -1 / Math.sqrt(3));
  });

  test("keeps the independently nearest triangle while pruning successive spatial queries", () => {
    const cells: number[][] = [];
    for (let x = 0; x < 4; ++x)
      for (let y = 0; y < 4; ++y)
        for (let z = 0; z < 2; ++z) cells.push([x, y, z]);
    const mesh = createSignedVoxelUnion(cells);
    const read = Geometry.createSignedMeshQuery(mesh);
    const indices = mesh.indices!;
    const corners = indices.map((vertex) =>
      mesh.positions.slice(3 * vertex, 3 * vertex + 3),
    );
    for (const point of [
      [-1, 1.3, 2.6], [0.2, 1.35, 2.1], [0.4, 1.4, 1.9],
      [1.1, 1.5, 1], [2, 2, 1], [3.8, 1.65, 0.2],
      [4.2, 1.7, 0.05], [3.7, 4.1, -0.2], [-1, 1.3, 2.6],
    ]) {
      const hit = read(point);
      let bestSquared = Infinity;
      let witnessSquared = Infinity;
      for (let i = 0; i < corners.length; i += 3) {
        const candidate = closestTriangleDistanceSquaredOracle(
          point, corners[i]!, corners[i + 1]!, corners[i + 2]!,
        );
        bestSquared = Math.min(bestSquared, candidate);
        if (i / 3 === hit.triangle) witnessSquared = candidate;
      }
      near(hit.distance, Math.sqrt(bestSquared));
      near(Math.sqrt(witnessSquared), Math.sqrt(bestSquared));
    }
  });
});

describe("signed mesh admission", () => {
  test("allows an open cap and reports its boundary while closed admission refuses it", () => {
    const solid = octahedron();
    const cap = { ...solid, indices: solid.indices!.slice(0, 12) };
    const read = Geometry.createSignedMeshQuery(cap, { boundary: "open" });
    assert.ok(read([0, 0.5, 0]).signedDistance < 0);
    const above = read([0, 2, 0]);
    near(above.signedDistance, 1);
    assert.equal(above.feature, "vertex");
    assert.equal(above.boundary, false);
    const rim = read([0.55, 0.05, 0.55]);
    assert.equal(rim.feature, "edge");
    assert.equal(rim.boundary, true);
    near(rim.signedDistance, 0.15 / Math.sqrt(3));
    rim.normal.forEach((component) => near(component, 1 / Math.sqrt(3)));
    assert.throws(() => Geometry.createSignedMeshQuery(cap), /paired oppositely wound/);
    const reversed = [...cap.indices];
    [reversed[0], reversed[1]] = [reversed[1]!, reversed[0]!];
    assert.throws(
      () => Geometry.createSignedMeshQuery({ ...cap, indices: reversed }, { boundary: "open" }),
      /singly or oppositely paired/,
    );
    const closed = Geometry.createSignedMeshQuery(solid);
    const open = Geometry.createSignedMeshQuery(solid, { boundary: "open" });
    const boundaryPoint = [1.2, -0.1, 0];
    assert.deepEqual(open(boundaryPoint), closed(boundaryPoint));
    assert.equal(open(boundaryPoint).boundary, false);
  });

  test("welds unindexed corners and ignores unused positions but rejects disconnected fans", () => {
    const mesh = octahedron();
    const unindexed = mesh.indices!.flatMap((index) => mesh.positions.slice(3 * index, 3 * index + 3));
    near(Geometry.createSignedMeshQuery(indexed(unindexed, null))([2, 0, 0]).signedDistance, 1);
    near(Geometry.createSignedMeshQuery({ ...mesh, positions: [...mesh.positions, 20, 20, 20] })([2, 0, 0]).signedDistance, 1);
    assert.throws(() => Geometry.createSignedMeshQuery(pairOfOctahedra(2, false)), /disconnected surface fans/);
    const faces = mesh.indices!;
    for (const indices of [
      faces.slice(3),
      [faces[1]!, faces[0]!, ...faces.slice(2)],
      [...faces, ...faces.slice(0, 3)],
    ])
      assert.throws(
        () => Geometry.createSignedMeshQuery({ ...mesh, indices }),
        /paired oppositely wound/,
      );
  });

  test("refuses malformed topology, coordinates and query extents", () => {
    const source = octahedron();
    for (const mesh of [
      indexed([], []),
      { ...source, positions: [0] },
      { ...source, indices: [0, 1] },
      { ...source, indices: [0, 1, 99] },
      { ...source, indices: [0, 0, 0] },
      indexed([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2, 0, 2, 1]),
      indexed([0, 0, 0, 1, 0, 0, 1, 1e-12, 0], [0, 1, 2]),
      { ...source, positions: source.positions.map((value) => value * 1e100) },
      { ...source, positions: source.positions.map((value) => value * 1e200) },
    ]) assert.throws(() => Geometry.createSignedMeshQuery(mesh), /Signed/);
    const read = Geometry.createSignedMeshQuery(source);
    const closed = Geometry.createSignedMeshQuery(source, { boundary: "closed" });
    assert.deepEqual(read([0, 0, 0]), closed([0, 0, 0]));
    for (const point of [[], [0, 0], [0, 0, 0, 0], [1e308, 0, 0]])
      assert.throws(() => read(point), /Signed mesh/);
  });
});

function indexed(positions: number[], indices: number[] | null): IAutoMovieMesh {
  return { positions, indices, normals: null, uvs: null, skin: null };
}

function octahedron(x: number = 0): IAutoMovieMesh {
  return indexed(
    [x + 1, 0, 0, x - 1, 0, 0, x, 1, 0, x, -1, 0, x, 0, 1, x, 0, -1],
    [2, 4, 0, 2, 1, 4, 2, 5, 1, 2, 0, 5, 3, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0],
  );
}

function pairOfOctahedra(separation: number, rightFirst: boolean): IAutoMovieMesh {
  const left = octahedron();
  const right = octahedron(separation);
  const faces = right.indices!.map((index) => index + 6);
  return indexed(
    [...left.positions, ...right.positions],
    rightFirst ? [...faces, ...left.indices!] : [...left.indices!, ...faces],
  );
}

function notchedPrism(): IAutoMovieMesh {
  // CCW base of an L with a concave corner at (1, 1).
  const outline = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
  const triangles = [[0, 1, 3], [1, 2, 3], [0, 3, 5], [3, 4, 5]] as const;
  const positions = [0, 1].flatMap((z) => outline.flatMap(([x, y]) => [x!, y!, z]));
  const faces = triangles.flatMap(([a, b, c]) => [a, c, b, a + 6, b + 6, c + 6]);
  for (let i = 0; i < outline.length; i++) {
    const next = (i + 1) % outline.length;
    faces.push(i, next, next + 6, i, next + 6, i + 6);
  }
  return indexed(positions, faces);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `Expected ${actual} within 1e-9 of ${expected}.`);
}
