import assert from "node:assert/strict";
import { test } from "vitest";

import type { INavigationFace } from "./INavigationFace";
import type { INavigationFloor } from "./INavigationFloor";
import type { IVoxelSpan } from "./IVoxelSpan";
import { buildNavigationMesh } from "./buildNavigationMesh";
import { prepareNavigationFloors } from "./prepareNavigationFloors";

const tile: IVoxelSpan = { bottom: 0, top: 1, walkable: true };

test("the exposed top owns support after a bridge joins two solids", () => {
  const bridge: IVoxelSpan = { bottom: 1, top: 2, walkable: true };
  const wall: IVoxelSpan = { bottom: 2, top: 3, walkable: false };
  const deck: IVoxelSpan = { bottom: 2, top: 4, walkable: true };
  const columns: IVoxelSpan[][] = [
    [wall, bridge, tile],
    [tile, wall, bridge],
    [deck, wall, bridge, tile],
    [tile, { ...wall, bottom: 0, top: 1 }],
    [{ ...tile, top: 3 }, { ...deck, bottom: 1 }],
  ];
  const floors: readonly INavigationFloor[] = prepareNavigationFloors(5, columns);
  assert.deepEqual(
    floors.map(({ x, y }: INavigationFloor) => [x, y]),
    [[2, 4], [3, 1], [4, 4]],
  );
  assert.deepEqual(
    prepareNavigationFloors(5, columns.map((spans: IVoxelSpan[]) => spans.reverse())),
    floors,
  );
});

test("exact headroom admits the lower deck without linking storeys", () => {
  const upper: IVoxelSpan = { bottom: 6, top: 7, walkable: true };
  const roof: IVoxelSpan = { bottom: 3, top: 4, walkable: false };
  const floors: readonly INavigationFloor[] = prepareNavigationFloors(4, [
    [upper, tile], [tile, upper], [tile, roof, upper], [tile],
  ]);
  const faces: readonly INavigationFace[] = buildNavigationMesh(floors, 5, 0);
  assert.deepEqual(
    faces.map(({ minX, maxX, y, region }: INavigationFace) => [minX, maxX, y, region]),
    [[0, 2, 1, 0], [3, 4, 1, 1], [0, 3, 7, 2]],
  );
  assert.equal(buildNavigationMesh(floors, 6, 0).length, 2);
  assert.equal(buildNavigationMesh(floors, 2, 0).length, 2);
  assert.deepEqual(buildNavigationMesh(floors, 5, 0), faces);
});

test("split and rejoin around a hole without linking corners or gaps", () => {
  const cells: string[] = ["###..", "#.#..", "###..", "...#.", ".....", "...#."];
  const floors: readonly INavigationFloor[] = prepareNavigationFloors(
    5,
    [...cells.join("")].map((c: string) => c === "#" ? [tile] : []),
  );
  const faces: readonly INavigationFace[] = buildNavigationMesh(floors, 1, 0);
  assert.deepEqual(
    faces.map(({ neighbours }: INavigationFace) => neighbours),
    [[1, 2], [0, 3], [0, 3], [1, 2], [], []],
  );
  assert.deepEqual(faces.map((f: INavigationFace) => f.region), [0, 0, 0, 0, 1, 2]);
});

test("a 4099-cell run has one inset quad and no repeated source reads", () => {
  let reads: number = 0;
  const base: IVoxelSpan = {
    bottom: 0,
    get top(): number {
      reads++;
      return 1;
    },
    walkable: true,
  };
  const columns: IVoxelSpan[][] = Array.from({ length: 4099 * 3 }, () => [base]);
  const floors: readonly INavigationFloor[] = prepareNavigationFloors(4099, columns);
  assert.deepEqual(buildNavigationMesh(floors, 1, 1), [{
    minX: 1, maxX: 4098, minZ: 1, maxZ: 2, y: 1, neighbours: [], region: 0,
  }]);
  assert.deepEqual(buildNavigationMesh(floors, 1, 2), []);
  assert.equal(buildNavigationMesh(floors, 1, 0).length, 1);
  assert.equal(reads, columns.length);
});

test("a diagonal obstacle clears a 3-4-5 tangent but blocks a nearer cell", () => {
  const size: number = 25;
  const columns: IVoxelSpan[][] = Array.from({ length: size * size }, () => [tile]);
  columns[12 * size + 12] = [];
  const floors: readonly INavigationFloor[] = prepareNavigationFloors(size, columns);
  const faces: readonly INavigationFace[] = buildNavigationMesh(floors, 1, 5);
  function covered(x: number, z: number): boolean {
    return faces.some((f: INavigationFace): boolean =>
      f.minX <= x && x < f.maxX && f.minZ <= z && z < f.maxZ,
    );
  }
  assert.ok(covered(16, 17));
  assert.ok(covered(8, 7));
  assert.ok(!covered(16, 16));
  assert.ok(!covered(8, 8));
  assert.ok(covered(6, 12));
  assert.ok(!covered(7, 12));
});

test("eroded coverage equals exhaustive square distances across hole patterns", () => {
  const size: number = 13;
  const sites: number[] = [29, 61, 72, 83, 107];
  for (let mask: number = 0; mask < 1 << sites.length; mask++) {
    const columns: IVoxelSpan[][] = Array.from({ length: size * size }, () => [tile]);
    const holes: number[] = sites.filter((_: number, i: number) => mask & (1 << i));
    for (const hole of holes) columns[hole] = [];
    const floors: readonly INavigationFloor[] = prepareNavigationFloors(size, columns);
    for (const r of [1, 2, 3, 4]) {
      const faces: readonly INavigationFace[] = buildNavigationMesh(floors, 1, r);
      const coverage: Uint8Array = new Uint8Array(columns.length);
      for (const f of faces)
        for (let z: number = f.minZ; z < f.maxZ; z++)
          for (let x: number = f.minX; x < f.maxX; x++)
            coverage[z * size + x]!++;
      for (let i: number = 0; i < columns.length; i++) {
        const x: number = i % size;
        const z: number = Math.floor(i / size);
        const clear: boolean =
          x >= r && z >= r && x + r < size && z + r < size &&
          holes.every((hole: number): boolean => {
            const dx: number = Math.max(0, Math.abs(x - hole % size) - 1);
            const dz: number = Math.max(0, Math.abs(z - Math.floor(hole / size)) - 1);
            return dx * dx + dz * dz >= r * r;
          });
        assert.equal(coverage[i], Number(clear), `mask ${mask}, cell ${i}, radius ${r}`);
      }
    }
  }
});

test("rejects malformed solids and never rounds an agent to a smaller size", () => {
  assert.throws(() => prepareNavigationFloors(2, [[tile]]), RangeError);
  for (const top of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => prepareNavigationFloors(1, [[{ ...tile, top }]]), RangeError);
  assert.throws(() => buildNavigationMesh([], 0, 1), RangeError);
  assert.throws(() => buildNavigationMesh([], 1, 0.5), RangeError);
  assert.throws(() => buildNavigationMesh([], 1, -1), RangeError);
});
