import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { smoothHumanBodyWeights } from "./smoothHumanBodyWeights";

/** A strip of triangles whose vertices alternate between two unit-spaced rails. */
function strip(spine: readonly number[]): IHumanBodyWeightBinding {
  const count: number = spine.length;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    positions.push(v, v % 2, 0);
    if (v >= 2) indices.push(v - 2, v - 1, v);
  }
  const input: IHumanBodyWeightBinding = {
    positions,
    indices,
    normals: [],
    jointPositions: new Map(),
    coincident: Int32Array.from({ length: count }, (_: unknown, v: number): number => v),
    palette: ["hips", "spine"],
    paletteIndex: new Map([["hips", 0], ["spine", 1]]),
    boneIndices: new Array<number>(4 * count).fill(0),
    weights: new Array<number>(4 * count).fill(0),
    rows: createHumanBodyWeightDenseRows(count),
  };
  spine.forEach((share: number, v: number): void => {
    appendHumanBodyWeightDenseRow(
      input.rows,
      v,
      Int32Array.of(0, 1),
      2,
      Float64Array.of(1 - share, share),
      1,
    );
  });
  return input;
}

/** Each vertex's share on the spine. */
function read({ rows, coincident }: IHumanBodyWeightBinding): number[] {
  return Array.from(coincident, (_: number, v: number): number => {
    let share: number = 0;
    const from: number = rows.starts[v]!;
    for (let k: number = from; k < from + rows.counts[v]!; ++k)
      if (rows.slots[k] === 1) share += rows.weights[k]!;
    return share;
  });
}

/** Ten steps over the flagged vertices, as the reference code writes them. */
function reference(shares: readonly number[], flagged: readonly boolean[]): number[] {
  const w: number[] = [...shares];
  for (let step: number = 0; step < 10; ++step)
    for (let i: number = 0; i < w.length; ++i) {
      if (!flagged[i]) continue;
      const near: number[] = [i - 2, i - 1, i + 1, i + 2].filter(
        (n: number): boolean => n >= 0 && n < w.length,
      );
      w[i] =
        0.8 * w[i]! +
        near.reduce((sum: number, n: number): number => sum + (0.2 * w[n]!) / near.length, 0);
    }
  return w;
}

const STEP: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1];

test("every row stays without an unmatched vertex", (): void => {
  const input: IHumanBodyWeightBinding = strip(STEP);
  smoothHumanBodyWeights(input, [], 100);
  assert.deepEqual(read(input), STEP);
});

test("the search stops at the reach of an unmatched vertex and moves only what it reached", (): void => {
  const input: IHumanBodyWeightBinding = strip(STEP);
  // Vertices 2 to 6 lie within 2.1 of vertex 4; the others stay beyond.
  smoothHumanBodyWeights(input, [4], 2.1);
  const expected: number[] = reference(
    STEP,
    STEP.map((_: number, v: number): boolean => v >= 2 && v <= 6),
  );
  const actual: number[] = read(input);
  // Ten steps of at most five products on unit weights.
  for (let v: number = 0; v < STEP.length; ++v)
    assert.ok(Math.abs(actual[v]! - expected[v]!) < 100 * Number.EPSILON, `Vertex ${v}`);
  assert.deepEqual(actual.slice(0, 2), [0, 0]);
  assert.equal(actual[7], 1);
  assert.ok(actual[4]! < 1 && actual[3]! > 0);
});

test("a constant row is a fixed point and every row keeps its unit sum", (): void => {
  const constant: IHumanBodyWeightBinding = strip(new Array<number>(8).fill(0.25));
  smoothHumanBodyWeights(constant, [0, 4], 100);
  for (const share of read(constant)) assert.ok(Math.abs(share - 0.25) < 1e-14);

  const input: IHumanBodyWeightBinding = strip(STEP);
  smoothHumanBodyWeights(input, [4], 100);
  for (let v: number = 0; v < STEP.length; ++v) {
    const from: number = input.rows.starts[v]!;
    let sum: number = 0;
    for (let k: number = from; k < from + input.rows.counts[v]!; ++k)
      sum += input.rows.weights[k]!;
    assert.ok(Math.abs(sum - 1) < 1e-14);
  }
});

test("an anchored row feeds its neighbours and keeps its value", (): void => {
  const input: IHumanBodyWeightBinding = strip(STEP);
  input.rows.starts[7] = -1;
  input.rows.counts[7] = 0;
  const weights: number[] = Array.from(input.weights);
  weights[28] = 1;
  const anchored: IHumanBodyWeightBinding = { ...input, weights };
  smoothHumanBodyWeights(anchored, [4], 100);
  assert.equal(anchored.rows.starts[7], -1);
  const expected: number[] = reference(
    [...STEP.slice(0, 7), 0],
    STEP.map((_: number, v: number): boolean => v !== 7),
  );
  const actual: number[] = read(anchored);
  for (let v: number = 0; v < 7; ++v)
    assert.ok(Math.abs(actual[v]! - expected[v]!) < 100 * Number.EPSILON, `Vertex ${v}`);
});

test("a share below the stored resolution does not spread, and leaving it out stays below that resolution", (): void => {
  const trace: number = 1e-7;
  const input: IHumanBodyWeightBinding = strip([0, 0, 0, trace, 0, 0, 0, 0]);
  smoothHumanBodyWeights(input, [4], 100);
  assert.deepEqual(read(input), new Array<number>(8).fill(0));

  const kept: IHumanBodyWeightBinding = strip([0, 0, 0, 1e-3, 0, 0, 0, 0]);
  smoothHumanBodyWeights(kept, [4], 100);
  assert.ok(read(kept).every((share: number): boolean => share > 0));

  const mixed: IHumanBodyWeightBinding = strip([0.5, 0.5, 1 - trace, 0.5, 0.5, 0.5, 0.5, 0.5]);
  smoothHumanBodyWeights(mixed, [4], 100);
  const expected: number[] = reference(
    [0.5, 0.5, 1 - trace, 0.5, 0.5, 0.5, 0.5, 0.5], new Array<boolean>(8).fill(true),
  );
  for (const [v, share] of read(mixed).entries())
    assert.ok(Math.abs(share - expected[v]!) < 0.5 / 65535, `Vertex ${v}`);
});

test("seam copies act as one vertex", (): void => {
  const input: IHumanBodyWeightBinding = strip(STEP);
  const whole: IHumanBodyWeightBinding = strip(STEP);
  smoothHumanBodyWeights(whole, [4], 100);
  // Split vertex 4 off the last triangles as a ninth vertex on its place.
  const seam: IHumanBodyWeightBinding = {
    ...input,
    positions: [...Array.from(input.positions), 4, 0, 0],
    indices: Array.from(input.indices, (v: number, i: number): number =>
      v === 4 && i >= 12 ? 8 : v,
    ),
    coincident: Int32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 4),
    weights: new Array<number>(36).fill(0),
    boneIndices: new Array<number>(36).fill(0),
    rows: {
      ...input.rows,
      starts: Int32Array.from([...input.rows.starts, -1]),
      counts: Int32Array.from([...input.rows.counts, 0]),
    },
  };
  smoothHumanBodyWeights(seam, [4], 100);
  assert.deepEqual(read(seam).slice(0, 8), read(whole));
  assert.equal(seam.rows.starts[8], -1);
});
