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
