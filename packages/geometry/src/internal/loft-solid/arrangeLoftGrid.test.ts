import assert from "node:assert/strict";
import { test } from "vitest";

import { arrangeLoftGrid } from "./arrangeLoftGrid";

test("a closed grid with empty rows and split cells reads each corner once and packs enclosing boxes", () => {
  for (const rows of [8, 16]) {
    const columns = 4;
    const corner = (r: number, c: number): number => (c % columns) * (rows + 1) + r;
    const positions = new Float64Array(3 * columns * (rows + 1));
    const source: number[] = [];
    const starts: number[] = [0];
    for (let c = 0; c < columns; ++c) for (let r = 0; r <= rows; ++r) {
      const a = corner(r, c);
      positions.set([c === 0 || c === 3 ? -1 : 1, r, c < 2 ? -1 : 1], 3 * a);
      if (r === rows) continue;
      const b = corner(r, c + 1);
      if (r % 4 !== 0) source.push(a, b, a + 1);
      if (r % 4 > 1) source.push(a + 1, b, b + 1);
      starts.push(source.length / 3);
    }
    let reads = 0;
    const grid = arrangeLoftGrid({
      positions, rows, columns, corner, starts: Int32Array.from(starts),
      source: new Proxy(source, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      }),
    });
    assert.equal(reads, source.length);
    const { nodes, bounds, triangles } = grid;
    const walk = (n: number): number[] => {
      const a = nodes[2 * n]!;
      const b = nodes[2 * n + 1]!;
      assert.ok(b > 0 ? a > n && b > n : b >= -4 && b < 0);
      const ids = b > 0 ? [...walk(a), ...walk(b)] : Array.from(triangles.subarray(3 * a, 3 * (a - b)));
      for (let axis = 0; axis < 3; ++axis) {
        const points = ids.map((id) => positions[3 * id + axis]!);
        assert.equal(bounds[6 * n + axis], Math.min(...points));
        assert.equal(bounds[6 * n + axis + 3], Math.max(...points));
      }
      return ids;
    };
    const faces = (ids: number[]) => Array.from({ length: ids.length / 3 }, (_, i) =>
      ids.slice(3 * i, 3 * i + 3).join(",")).sort();
    assert.deepEqual(faces(walk(0)), faces(source));
  }
});

test("records ordered unreferenced vertices in loose and handles sparse empty halves cleanly", () => {
  const rows: number = 8;
  const columns: number = 8;
  const corner = (r: number, c: number): number => c * (rows + 1) + r;
  const positions: Float64Array = new Float64Array(3 * (columns + 1) * (rows + 1));
  for (let c: number = 0; c <= columns; ++c)
    for (let r: number = 0; r <= rows; ++r)
      positions.set([c, r, 0], 3 * corner(r, c));
  const source: number[] = [];
  const starts: number[] = [0];
  // Populate only two sparse clusters at opposite corners so both dimensions split and skip empty halves.
  for (let c: number = 0; c < columns; ++c)
    for (let r: number = 0; r < rows; ++r) {
      const inCorner: boolean = (c < 2 && r < 2) || (c >= 6 && r >= 6);
      if (inCorner) {
        const a: number = corner(r, c);
        const b: number = corner(r, c + 1);
        source.push(a, b, a + 1, a + 1, b, b + 1);
      }
      starts.push(source.length / 3);
    }
  const grid = arrangeLoftGrid({ positions, rows, columns, corner, starts: Int32Array.from(starts), source });
  const referenced: Set<number> = new Set(source);
  const expectedLoose: number[] = [];
  for (let v: number = 0; v < positions.length / 3; ++v)
    if (!referenced.has(v)) expectedLoose.push(v);
  assert.deepEqual(Array.from(grid.loose), expectedLoose);
  assert.equal(grid.triangles.length, source.length);
  assert.ok(grid.nodes[1]! > 0);
});
