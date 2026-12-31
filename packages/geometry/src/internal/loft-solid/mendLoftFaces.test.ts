import assert from "node:assert/strict";
import { test } from "vitest";

import { loftFaceMargin } from "./loftFaceMargin";
import { mendLoftFaces } from "./mendLoftFaces";

const SIDE: number = 7;
const at = (i: number, j: number): number => j * SIDE + i;

/** Flat sheet of unit cells that faces up, with some vertices moved, and one below that closes it. */
const sheet = (moved: Readonly<Record<number, readonly [number, number]>>): { readonly positions: number[]; readonly normals: number[]; readonly indices: number[] } => {
  const count: number = SIDE * SIDE;
  const positions: number[] = [];
  const normals: number[] = [];
  for (const up of [1, -1])
    for (let id: number = 0; id < count; ++id) {
      const [x, y] = (up > 0 ? moved[id] : undefined) ?? [id % SIDE, Math.floor(id / SIDE)];
      positions.push(x, y, up);
      normals.push(0, 0, up);
    }
  const indices: number[] = [];
  for (let j: number = 0; j + 1 < SIDE; ++j)
    for (let i: number = 0; i + 1 < SIDE; ++i) {
      const [a, b, c, d]: [number, number, number, number] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      indices.push(a, b, c, a, c, d, count + a, count + c, count + b, count + a, count + d, count + c);
    }
  return { positions, normals, indices };
};

const countTurned = ({ positions, normals }: { readonly positions: readonly number[]; readonly normals: readonly number[] }, indices: readonly number[]): number =>
  Array.from({ length: indices.length / 3 }, (_, f) => indices.slice(3 * f, 3 * f + 3))
    .filter((face) => loftFaceMargin(positions, normals, face) <= 0).length;

const mend = (mesh: ReturnType<typeof sheet>, creased: (id: number) => boolean = () => false): ReturnType<typeof mendLoftFaces> => {
  const ids: number[] = Array.from({ length: mesh.positions.length / 3 }, (_, id) => id);
  return mendLoftFaces({ ...mesh, creased: ids.map(creased), cells: ids.map(() => 1), half: null, measure: () => 0 });
};

test("a mesh without a turned face comes back as it is", () => {
  const mesh = sheet({});
  const { indices, dropped } = mend(mesh);
  assert.equal(indices, mesh.indices);
  assert.equal(dropped.size, 0);
});

test("a vertex pushed past its neighbors goes into one of them, and every face looks up again", () => {
  const mesh = sheet({ [at(3, 3)]: [4.4, 3.1] });
  assert.ok(countTurned(mesh, mesh.indices) > 0);
  const { indices, dropped } = mend(mesh);
  assert.equal(countTurned(mesh, indices), 0);
  // Every vertex that leaves takes the two faces of its edge along.
  assert.equal(indices.length, mesh.indices.length - 6 * dropped.size);
  for (const id of dropped) assert.ok(!indices.includes(id));
});

test("the vertices that a fold leaves alone stay, whatever is turned elsewhere", () => {
  const mesh = sheet({ [at(3, 3)]: [4.4, 3.1] });
  const { dropped } = mend(mesh);
  assert.ok(dropped.size <= 2, [...dropped].join());
  for (const id of dropped) assert.ok(Math.abs(id % SIDE - 3.5) < 2 && Math.abs(Math.floor(id / SIDE) - 3) < 2);
});

test("a tetrahedron keeps its four faces, for less would lie on each other", () => {
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  // All normals look one way, so the far faces are turned whatever is done.
  const normals: number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  const indices: number[] = [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3];
  const result = mend({ positions, normals, indices });
  assert.deepEqual([result.indices, result.dropped.size], [indices, 0]);
});

test("transfers a contended quad diagonal from a sound neighbor to mend a turned quad without dropping vertices", () => {
  // Quad 1 [0,1,2,3] is sound on both diagonals (0,2) and (1,3), initially split on (0,2).
  // Quad 2 [0,4,2,5] is hollow at corner 2 so (4,5) turns (4,2,5) over, while (0,2) is sound on both triangles.
  // Back apex 6 = (0.5, 0.5, -2) closes every boundary edge with strictly positive outward back-face margins.
  const positions: number[] = [
    0, 0, 0,
    1, 0, 0,
    1, 1, 0,
    0, 1, 0,
    3, 1, 0,
    1, 3, 0,
    0.5, 0.5, -2,
  ];
  const normals: number[] = [
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, -3,
  ];
  const indices: number[] = [
    0, 1, 2,
    0, 2, 3,
    4, 2, 5,
    4, 5, 0,
    1, 0, 6,
    2, 1, 6,
    3, 2, 6,
    0, 3, 6,
    4, 0, 6,
    2, 4, 6,
    5, 2, 6,
    0, 5, 6,
  ];
  assert.equal(countTurned({ positions, normals }, indices), 1);
  const { indices: mended, dropped } = mend({ positions, normals, indices });
  assert.equal(countTurned({ positions, normals }, mended), 0);
  assert.equal(dropped.size, 0);
});
