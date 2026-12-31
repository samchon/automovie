import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import type { IQuadGridHole } from "./IQuadGridHole";
import { alignSketchColumnsToLoop } from "./alignSketchColumnsToLoop";
import { sampleSketchInto } from "./sampleSketchInto";
import { sketchRingCenter } from "./sketchRingCenter";

test("the ring centre follows the sampled section between rows and across a closed seam", () => {
  const rows = [0, 4].map((h): AutoMovieVector3Tuple[] => [
    [h + 2, h * 2, -h], [h, h * 2, 2 - h], [h - 2, h * 2, -h], [h, h * 2, -2 - h],
  ]);
  const capped: IHumanSkinSketch = { detail: 1, rows, start: [0, -1, 0], end: [4, 9, -4] };
  assert.deepEqual(sketchRingCenter(capped, 0.25), [1, 2, -1]);
  assert.deepEqual(sketchRingCenter(capped, 0.75, true), [-3, 6, -3]);
  assert.deepEqual(sketchRingCenter(capped, 1.25), [4, 8, -4]);
  const closed: IHumanSkinSketch = { detail: 1, rows };
  assert.deepEqual(sketchRingCenter(closed, 1.25), [3, 6, -3]);
  assert.deepEqual(sketchRingCenter(closed, -0.25), [1, 2, -1]);
});

test("bilinear sampling wraps across the last column in either direction before reflecting", () => {
  const sketch: IHumanSkinSketch = {
    detail: 1, start: [0, -1, 0], end: [0, 3, 0],
    rows: [0, 2].map((y) => [[4, y, 0], [0, y, 4], [-4, y, 0], [0, y, -4]] as AutoMovieVector3Tuple[]),
  };
  const out = new Float64Array(5).fill(17);
  for (const column of [-8.25, -0.25, 3.75, 7.75])
    for (const mirror of [true, false]) {
      sampleSketchInto(sketch, 0.25, column, mirror, out, 1);
      assert.deepEqual([...out], [17, mirror ? -3 : 3, 0.5, -1, 17]);
    }
  for (const column of [-4, -0, 0, 4]) {
    sampleSketchInto(sketch, 1, column, false, out, 1);
    assert.deepEqual([...out], [17, 4, 2, 0, 17]);
  }
});

test.each([31, 32])("loop alignment retains the first tie and both windings with %i samples", (count) => {
  const row = Array.from({ length: count }, (_, i): AutoMovieVector3Tuple => {
    const a = 2 * Math.PI * i / count;
    return [Math.cos(a), 0, Math.sin(a)];
  });
  const sketch: IHumanSkinSketch = { detail: 1, rows: [row, row] };
  for (const direction of [1, -1])
    for (const reflected of [true, false]) {
      const columns = row.map((_, k) => (count + 7 + direction * k) % count);
      const loop = columns.map((i): AutoMovieVector3Tuple => {
        const [x, y, z] = row[i]!;
        return [reflected ? -x : x, y, z];
      });
      const aligned = alignSketchColumnsToLoop(sketch, 0, loop, reflected);
      assert.deepEqual([...aligned].map((x) => Math.round(x) % count), columns);
    }
  const point = row.map((): AutoMovieVector3Tuple => [0, 0, 0]);
  const tied = alignSketchColumnsToLoop({ detail: 1, rows: [point, point] }, 0, point);
  assert.deepEqual([...tied], point.map((_, i) => i));
});

test.each([16, 32])("loop alignment stops scoring a losing traversal at %i samples", (count) => {
  const cols = count * 2;
  const steps = count < 32 ? count : count / 2;
  const measure = (tied: boolean): number => {
    const row = Array.from({ length: cols }, (_, i): AutoMovieVector3Tuple => {
      const a = 2 * Math.PI * i / cols;
      return tied ? [0, 0, 0] : [Math.cos(a), 0, Math.sin(a)];
    });
    const at = Array.from({ length: count }, (_, i) => (cols - 2 * i) % cols);
    const target = at.map((i) => row[i]!);
    // Only the sampled ring has 3 * cols entries. Each squared distance
    // reads all three coordinates of one point on that ring.
    const original = globalThis.Float64Array;
    let reads = 0;
    globalThis.Float64Array = new Proxy(original, {
      construct(type, args, newTarget) {
        const array: Float64Array = Reflect.construct(type, args, newTarget);
        if (array.length !== 3 * cols) return array;
        return new Proxy(array, {
          get(buffer, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(buffer, key, buffer);
          },
        });
      },
    });
    try {
      const result = alignSketchColumnsToLoop({ detail: 1, rows: [row, row] }, 0, target);
      assert.deepEqual([...result].map((x) => Math.round(x) % cols), tied ? at.map((_, i) => 2 * i) : at);
      return reads / 3;
    } finally {
      globalThis.Float64Array = original;
    }
  };
  // The first score needs every term. Each remaining tie needs just one.
  const tied = measure(true);
  assert.equal(tied, steps + 2 * cols - 1);
  const reversed = measure(false);
  assert.ok(reversed > tied && reversed < 2 * cols * steps);
});

test("a cylindrical grid samples exactly the vertices incident to surviving cells in row order", () => {
  const rows = 7;
  const cols = 9;
  const holes: IQuadGridHole[] = [
    { id: "wrapped", r0: 1, r1: 4, c0: -2, c1: 2 },
    { id: "overlap", r0: 3, r1: 5, c0: 8, c1: 12 },
    { id: "touch", r0: 2, r1: 4, c0: 3, c1: 6 },
    { id: "rim", r0: 0, r1: 2, c0: 3, c1: 6 },
  ];
  const index = (r: number, c: number) => r * cols + (c + cols) % cols;
  const cells: number[][] = [];
  for (let r = 0; r < rows - 1; ++r)
    for (let c = 0; c < cols; ++c) {
      if (holes.some(({ r0, r1, c0, c1 }) => r0 <= r && r < r1 &&
        [c - cols, c, c + cols].some((k) => c0 <= k && k < c1))) continue;
      cells.push([index(r, c), index(r + 1, c), index(r + 1, c + 1), index(r, c + 1)]);
    }
  const active = [...new Set(cells.flat())].sort((a, b) => a - b);
  const expected = Array.from({ length: rows * cols }, (_, i) => active.indexOf(i));
  const builder = new HumanQuadManifoldBuilder();
  const sampled: number[] = [];
  const original = globalThis.Uint8Array;
  let maskBytes = 0;
  globalThis.Uint8Array = new Proxy(original, {
    construct(type, args, newTarget) {
      const array: Uint8Array = Reflect.construct(type, args, newTarget);
      maskBytes += array.byteLength;
      return array;
    },
  });
  let result: ReturnType<HumanQuadManifoldBuilder["buildCylinderGrid"]>;
  try {
    result = builder.buildCylinderGrid(rows, cols, holes, (r, c) => {
      sampled.push(index(r, c));
      return builder.addVertexXYZ(1, r, c, 0, r, c / cols);
    });
  } finally {
    globalThis.Uint8Array = original;
  }
  assert.equal(maskBytes, (rows + 1) * cols);
  assert.deepEqual(sampled, active);
  assert.deepEqual([...result.grid], expected);
  assert.equal(builder.vertexCount, active.length);
  assert.equal(builder.triangleCount, 2 * cells.length);
  const mesh = builder.finalize(["grid"], [], true, false);
  const indices = cells.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].map((v) => expected[v!]!));
  assert.deepEqual([...mesh.indices], indices);
  assert.deepEqual(result.bottomLoop, expected.slice(0, cols));
  assert.deepEqual(result.topLoop, Array.from({ length: cols }, (_, i) => expected[index(rows - 1, -i)]));
  // Traverse the opening from the far side of the periodic seam.
  const rim = [
    [1, 7], [2, 7], [3, 7], [4, 7], [4, 8], [4, 0], [4, 1],
    [4, 2], [3, 2], [2, 2], [1, 2], [1, 1], [1, 0], [1, 8],
  ] as const;
  assert.deepEqual(result.holeLoops.get("wrapped"), rim.map(([r, c]) => expected[index(r, c)]));
});
