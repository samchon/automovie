import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanLashCrossing } from "./prepareHumanLashCrossing";

test.each([16, 32])("Preserve small eyelash crossings when the triangle determinant scales down for %i folds", (count) => {
  let hits = 0;
  for (let i = 0; i < count; ++i) {
    for (const scale of [1, 10, 1]) {
      const leg = 2e-6 * scale;
      const reach = 0.001 * scale;
      const x = i * leg;
      const crosses = prepareHumanLashCrossing({
        positions: [x, 0, 0, x + leg, 0, 0, x, leg, 0],
        indices: i % 2 ? [0, 2, 1] : [0, 1, 2],
      }, [{ seat: [x, 0, 0] }], reach);
      const path = Float64Array.of(0, 0, 0, 0, 0, reach);
      assert.equal(crosses([x, 0, -reach / 2], path), true);
      assert.equal(crosses([x, leg / 2, -reach], path), true);
      assert.equal(crosses([x, 0, -reach / 200000], path), false);
      assert.equal(crosses([x, 0, -reach / 50000], path), true);
      if (crosses([x + leg / 3, leg / 3, -reach / 2], path)) ++hits;
      assert.equal(crosses([x + leg * 0.75, leg * 0.75, -reach / 2], path), false);
      assert.equal(crosses([x + leg / 3, leg / 3, 0], path), false);
    }
  }
  // A slant ray crosses the triangle's box in several bins but misses
  // the triangle itself. Its end x is read once for bounds and once per
  // distinct candidate in the narrow phase.
  const positions = Array.from({ length: count }, (_, i) => {
    const x = i * 1e-7;
    return [x, 0, 0, x, 0.001, 0, x, 0, 0.001];
  }).flat();
  const detect = prepareHumanLashCrossing({
    positions, indices: Array.from({ length: 3 * count }, (_, i) => i),
  }, [{ seat: [0, 0, 0] }], 0.002);
  let reads = 0;
  const path = new Proxy(Float64Array.of(0, 0, 0, 0.002, 0, 0.0015), {
    get(target, key) {
      if (key === "3") ++reads;
      return Reflect.get(target, key, target);
    },
  });
  assert.equal(detect([-0.001, 0.00075, 0], path), false);
  assert.equal(reads, count + 1);
  assert.equal(hits, 3 * count);
});

test.each([8, 16])("packs %i possible folds in one source pass and skips an empty row", (count) => {
  const coordinates: number[] = [];
  for (let i = 0; i < count; ++i) {
    const x = 0.0005 + i / 100000;
    coordinates.push(x, 0.001, 0, x, -0.001, 0.001, x, -0.001, -0.001);
  }
  const reads = { indices: 0, positions: 0, path: 0 };
  const measured = <T extends number[] | Float64Array>(values: T, kind: keyof typeof reads): T =>
    new Proxy(values, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[kind];
        return Reflect.get(target, key, target);
      },
    });
  const surface = {
    indices: measured(Array.from({ length: 3 * count }, (_, i) => i), "indices"),
    positions: measured(coordinates, "positions"),
  };
  const ray = Float64Array.of(0, 0, 0, 0.001, 0, 0);
  assert.equal(prepareHumanLashCrossing(surface, [], 0.003)([0, 0, 0], measured(ray, "path")), false);
  const empty = { ...reads };
  reads.indices = 0;
  reads.positions = 0;
  reads.path = 0;
  const crosses = prepareHumanLashCrossing(surface, [{ seat: [0, 0, 0] }], 0.003);
  assert.equal(crosses([0, 0, 0], ray), true);
  assert.equal(crosses([0, 0, 0], Float64Array.of(0, 0, 0, 0.0004, 0, 0)), false);
  assert.equal(crosses([0, 0, 0], ray), true);
  assert.deepEqual({ empty, reads }, {
    empty: { indices: 0, positions: 0, path: 0 },
    reads: { indices: 3 * count, positions: coordinates.length, path: 0 },
  });
});

test("a fold sharing one corner cuts a lash halfway along its first segment", (): void => {
  // The first triangle holds the root. The second leaves it at the top
  // corner and crosses the X axis 0.5 mm in front of the seat.
  const positions = [
    0, 1, 0, 0, -1, 1, 0, -1, -1, 1, -1, 1, 1, -1, -1, 0, 1, 0,
  ].map((mm) => mm / 1000);
  for (const corner of [0, 5]) {
    const crosses = prepareHumanLashCrossing(
      { positions, indices: [0, 1, 2, corner, 3, 4] }, [{ seat: [0, 0, 0] }], 0.001,
    );
    for (const [mm, hit] of [[1, true], [0.25, false], [-1, false]] as const)
      assert.equal(crosses([0, 0, 0], new Float64Array([0, 0, 0, mm / 1000, 0, 0])), hit);
  }
});

test("crossing detection handles triangles spanning multiple lateral bins and misses outside bounds", (): void => {
  // Two baffles at opposite ends of a 30 mm lid (z=0.002 and z=0.028) plus one wide baffle spanning z=[0.010, 0.020].
  const positions: number[] = [
    0.0005, -0.002, 0.001, 0.0005, 0.002, 0.001, 0.0005, 0, 0.003,
    0.0005, -0.002, 0.027, 0.0005, 0.002, 0.027, 0.0005, 0, 0.029,
    0.0005, -0.002, 0.010, 0.0005, 0.002, 0.010, 0.0005, 0, 0.020,
  ];
  const indices: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const crosses = prepareHumanLashCrossing(
    { positions, indices },
    [{ seat: [0, 0, 0] }, { seat: [0, 0, 0.03] }],
    0.005,
  );
  const shaft = new Float64Array([0, 0, 0, 0.001, 0, 0]);
  assert.equal(crosses([0, 0, 0.002], shaft), true);
  assert.equal(crosses([0, 0, 0.015], shaft), true);
  assert.equal(crosses([0, 0, 0.028], shaft), true);
  assert.equal(crosses([0, 0, 0.006], shaft), false);
  assert.equal(crosses([0, 0, 0.05], shaft), false);
});
