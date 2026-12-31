import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { softThing } from "./softThing";

describe("Preparation of fixed case meshes", () => {
  const at = { x: 0, y: 0, z: 0 };
  const size = { id: "panel", width: 2, length: 4, at, matter: "bunting" } as const;
  const sheet = (body: ReturnType<typeof softThing.cloth>) => {
    assert.ok(body.rig.type === "rig");
    const grid = body.rig.loose?.[0];
    assert.ok(grid?.type === "sheet");
    return grid;
  };

  for (const count of [8, 16]) {
    test(`a different initial shape does not rebuild ${count} triangle grids`, () => {
      let places = 0;
      const begins = (x: number, z: number) => {
        ++places;
        return { x, y: x + z, z };
      };
      const builds = vi.spyOn(Uint32Array, "from");
      const copies = vi.spyOn(Uint32Array.prototype, "slice");
      try {
        const plain = sheet(softThing.cloth(size));
        assert.equal(places, 0);
        assert.equal(plain.begin, undefined);
        const panels = Array.from({ length: count }, () => sheet(softThing.cloth({ ...size, begins })));
        assert.equal(places, count * 81);
        assert.equal(copies.mock.calls.length, count + 1);
        assert.equal(new Set(copies.mock.contexts).size, 1);
        for (const grid of panels) {
          assert.notEqual(grid.triangles, plain.triangles);
          assert.deepEqual(grid.triangles, plain.triangles);
          assert.deepEqual(grid.rest, plain.rest);
          assert.deepEqual(grid.begin?.slice(-3), Float64Array.of(2, 6, 4));
        }
        assert.equal(plain.triangles.length, 384);
        assert.deepEqual(plain.triangles.slice(0, 6), Uint32Array.of(0, 9, 1, 1, 9, 10));
        assert.deepEqual(plain.triangles.slice(-6), Uint32Array.of(70, 79, 71, 71, 79, 80));
        assert.ok(builds.mock.calls.length <= 1, String(builds.mock.calls.length));
      } finally {
        copies.mockRestore();
        builds.mockRestore();
      }
    });

    test(`${count} closed tubes and open sheets keep different edge indices and materials`, () => {
      const ring = { at, breadth: 0.2, depth: 0.3, leans: 0 };
      const copies = vi.spyOn(Uint32Array.prototype, "slice");
      try {
        for (let i = 0; i < count; ++i) {
          const knit = softThing.tube({ id: "tube", matter: "knit", rings: [ring, { ...ring, at: { ...at, z: 1 } }] });
          const flat = softThing.cloth(size);
          const closed = sheet(knit);
          const open = sheet(flat);
          assert.deepEqual(closed.triangles.subarray(42, 48), Uint32Array.of(7, 15, 0, 0, 15, 8));
          assert.deepEqual(open.triangles.subarray(42, 48), Uint32Array.of(7, 16, 8, 8, 16, 17));
          assert.ok(knit.rig.type === "rig" && flat.rig.type === "rig");
          assert.deepEqual(knit.rig.materials, [{ id: "knit", friction: 0.5 }]);
          assert.deepEqual(flat.rig.materials, [{ id: "bunting", friction: 0.3 }]);
        }
        assert.equal(copies.mock.calls.length, 2 * count);
        assert.equal(new Set(copies.mock.contexts).size, 2);
      } finally {
        copies.mockRestore();
      }
    });

    test(`${count} rims have independent anchors, rest positions and winding`, () => {
      const rims = Array.from({ length: count }, () => sheet(softThing.rimmed({ ...size, sites: {} })));
      const first = rims[0]!;
      for (const buffer of [(grid: typeof first) => grid.rest, (grid: typeof first) => grid.triangles,
        (grid: typeof first) => grid.fixed[0]!.points, (grid: typeof first) => grid.fixed[1]!.points]) {
        const rows = rims.map((rim) => buffer(rim));
        assert.equal(new Set(rows).size, count);
        const value = rows[0]![0]!;
        rows[0]![0] = 42;
        assert.equal(rows[1]![0], value);
        rows[0]![0] = value;
        assert.deepEqual(rows[0], rows[1]);
      }
    });
  }
});
