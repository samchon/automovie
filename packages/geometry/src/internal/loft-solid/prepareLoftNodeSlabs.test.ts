import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLoftNodeSlabs } from "./prepareLoftNodeSlabs";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

test("a slab projects a shared vertex once per node even across leaf boundaries", () => {
  for (const count of [4, 8]) {
    // A fan on z = x + y. Each leaf holds half the fan and shares a spoke with the other.
    const points: number[] = [0, 0, 0];
    const faces: number[] = [];
    for (let i: number = 0; i <= count; ++i) {
      points.push(1, i, i + 1);
      if (i < count) faces.push(0, i + 1, i + 2);
    }
    const nodes: Int32Array = Int32Array.of(1, 2, 0, -count / 2, count / 2, -count / 2);
    const bounds: Float64Array = Float64Array.from(
      Array.from({ length: 3 }, () => [0, 0, 0, 1, count, count + 1]).flat(),
    );
    const measure = (positions: Float64Array, triangles: Int32Array) => {
      const areas: Float64Array = new Float64Array(3);
      const dipoles: Float64Array = sumTriangleDipoles(positions, triangles, nodes, areas);
      let reads: number = 0;
      const watched: Float64Array = new Proxy(positions, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      const slabs = prepareLoftNodeSlabs(watched, triangles, nodes, bounds, dipoles, areas);
      assert.ok(slabs);
      for (const offset of [0, 5, 10]) {
        assert.ok(slabs[offset + 3]! <= 0 && slabs[offset + 4]! >= 0);
        assert.ok(slabs[offset + 4]! - slabs[offset + 3]! < 0.35);
      }
      return { slabs, reads };
    };
    const shared = measure(Float64Array.from(points), Int32Array.from(faces));
    const split = measure(
      Float64Array.from(faces.flatMap((v) => points.slice(3 * v, 3 * v + 3))),
      Int32Array.from(faces, (_, i) => i),
    );
    assert.deepEqual(shared.slabs, split.slabs);
    const limit: number = 3 * (count + 2 + 2 * (count / 2 + 2));
    assert.ok(shared.reads <= limit);
    assert.ok(split.reads > limit);
  }
});
