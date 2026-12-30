import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";

test("a ribbon keeps its edges in order across a change of light and a repeated tip", (): void => {
  // A radial hair sees opposite exposed sides of a lock in successive rows.
  const cut: IHumanHairStrands = {
    points: 4, count: 1, keys: Uint32Array.of(3), tones: Float32Array.of(1),
    positions: Float64Array.of(0.09, 0, 0, 0.091, 0, 0, 0.092, 0, 0, 0.092, 0, 0),
    radii: new Float32Array(4).fill(0.0001),
  };
  const tilts = Float32Array.of(0, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 1);
  const { positions, normals } = emitHumanHairRibbons(
    cut, { tilts }, [0, 0, 0], new Float32Array(12).fill(1), [0],
  );
  let last: number[] | undefined;
  for (let i: number = 0; i < cut.points; ++i) {
    const span = [0, 1, 2].map((axis: number): number =>
      positions[6 * i + 3 + axis]! - positions[6 * i + axis]!);
    const diameter: number = Math.sqrt(span.reduce((sum, x) => sum + x * x, 0));
    assert.ok(Math.abs(diameter - 2 * cut.radii[i]!) < 1e-12);
    if (last) assert.ok(span.reduce((sum, x, k) => sum + x * last![k]!, 0) > 0);
    // The two edges still take their light from the exposed side.
    assert.ok((normals![6 * i + 2]! + normals![6 * i + 5]!) * tilts[3 * i + 2]! > 0);
    last = span;
  }
});

test("a ribbon reads each selected position and colour once, including its ends", (): void => {
  for (const points of [4, 8]) {
    const count: number = 3;
    const size: number = 3 * points * count;
    const line: Float64Array = Float64Array.from({ length: size }, (_, i) =>
      i % 3 === 0 ? 0.1 : i % 3 === 1 ? Math.floor(i / 3) * 0.002 : 0);
    // A repeated tip and a hair pointing straight away from the head.
    line.set(line.slice(-6, -3), size - 3);
    for (let i: number = 0; i < points; ++i) {
      line[3 * i] = 0.09 + i * 0.001;
      line[3 * i + 1] = 0;
    }
    const colours: Float32Array = Float32Array.from(line);
    const shade = { tilts: new Float32Array(size) };
    const cut: IHumanHairStrands = {
      points, count, positions: line, keys: Uint32Array.of(1, 2, 3),
      radii: new Float32Array(count * points).fill(0.0001),
      tones: new Float32Array(count).fill(1),
    };
    let reads: number = 0;
    function watch<T extends Float64Array | Float32Array>(data: T): T {
      return new Proxy(data, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
    }
    for (const selection of [[], [2], [2, 0]]) {
      reads = 0;
      const actual = emitHumanHairRibbons(
        { ...cut, positions: watch(line) }, shade, [0, 0, 0], watch(colours), selection,
      );
      assert.deepEqual(actual, emitHumanHairRibbons(cut, shade, [0, 0, 0], colours, selection));
      assert.ok(reads <= 6 * selection.length * points);
      assert.equal(actual.indices!.length, 12 * selection.length * (points - 1));
      for (let i: number = 0; i < selection.length * points; ++i)
        for (let axis: number = 0; axis < 3; ++axis) {
          const source: number = 3 * (points * selection[Math.floor(i / points)]! + i % points) + axis;
          const at: number = 6 * i + axis;
          assert.equal(actual.colors![at], colours[source]);
          assert.equal(actual.colors![at + 3], colours[source]);
          const middle: number = (actual.positions[at]! + actual.positions[at + 3]!) / 2;
          assert.ok(Math.abs(middle - line[source]!) < 1e-15);
        }
    }
  }
});
