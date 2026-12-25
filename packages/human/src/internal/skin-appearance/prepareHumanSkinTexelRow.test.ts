import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinTexelRow } from "./IHumanSkinTexelRow";
import { bakeHumanNailGloss } from "./bakeHumanNailGloss";
import { bakeHumanSkinMarks } from "./bakeHumanSkinMarks";
import { prepareHumanSkinTexelRow } from "./prepareHumanSkinTexelRow";

const SIZE: number = 16;

/** Two triangles covering the full square: triangle 0 carries lips and pores, triangle 1 pores alone. */
const UNWRAP: IHumanSkinUnwrap = {
  size: SIZE,
  sources: Int32Array.of(0, 1, 2, 3),
  indices: Uint32Array.of(0, 1, 2, 0, 2, 3),
  uvs: Float32Array.of(0, 0, 1, 0, 1, 1, 0, 1),
  charts: { count: 1, chart: Int32Array.of(0, 0), frames: new Float64Array(9) },
  density: Float64Array.of(SIZE),
};

const OWNERS: Int32Array = Int32Array.from(
  { length: SIZE * SIZE },
  (_: unknown, i: number): number => (i % SIZE) >= Math.floor(i / SIZE) ? 0 : 1,
);

const NAIL: Float32Array = new Float32Array(4);
const ROUGH: Float32Array = Float32Array.of(0.5, 0.55, 0.6, 0.52);
const OIL: Float32Array = Float32Array.of(0.4, 0.45, 0.35, 0.42);

function makeLip(counter: { calls: number }): IHumanLipTexels & { readonly ratio: readonly [number, number, number] } {
  return {
    triangles: Uint8Array.of(1, 0),
    ratio: [0.85, 0.55, 0.6],
    weigh(triangle: number, weights: readonly [number, number, number]): number {
      ++counter.calls;
      return triangle === 0 ? Math.max(0, Math.min(1, 0.2 + 0.6 * weights[1])) : 0;
    },
    detail(_triangle: number, weights: readonly [number, number, number]): readonly [number, number] {
      return [0, 0.3 * weights[2]];
    },
  };
}

function makePores(counter: { calls: number }): IHumanPoreTexels {
  return {
    triangles: Uint8Array.of(1, 1),
    depth(triangle: number, weights: readonly [number, number, number], vermilion: number): number {
      ++counter.calls;
      return (1 - vermilion) * (0.25 * weights[0] + 0.4 * weights[1] + 0.1 * (triangle + 1) * weights[2]);
    },
  };
}

const MARKS: Parameters<typeof bakeHumanSkinMarks>[2] = {
  hasMarks: (): boolean => true,
  sample(triangle: number, w0: number, w1: number, _w2: number, out: number[] | Float64Array): void {
    out[0] = triangle === 1 ? 0.5 * w0 + 0.2 * w1 : 0.1 * w1;
  },
};

const TINTS: Parameters<typeof bakeHumanSkinMarks>[3] = [{ ratio: [0.7, 0.5, 0.45], local: null }];

test("lockstep row baking evaluates pore depth and lip share once per distinct (texel, weights, lip) with byte-identical output", (): void => {
  const refLipCount: { calls: number } = { calls: 0 };
  const refPoreCount: { calls: number } = { calls: 0 };
  const refLip = makeLip(refLipCount);
  const refPores = makePores(refPoreCount);
  const refGloss = bakeHumanNailGloss(
    UNWRAP, OWNERS, NAIL, ROUGH, OIL, 0.4,
    (t, w): number => refPores.depth(t, w, refLip.triangles[t] === 1 ? refLip.weigh(t, w) : 0),
    null,
    (t, w): number => refLip.triangles[t] === 1 ? refLip.weigh(t, w) : 0,
  );
  const refMarks: Uint8Array = bakeHumanSkinMarks(UNWRAP, OWNERS, MARKS, TINTS, refLip, refPores);

  const sharedLipCount: { calls: number } = { calls: 0 };
  const sharedPoreCount: { calls: number } = { calls: 0 };
  const sharedLip = makeLip(sharedLipCount);
  const sharedPores = makePores(sharedPoreCount);
  const row: IHumanSkinTexelRow = prepareHumanSkinTexelRow(SIZE);
  let glossRow: ((y: number) => void) | undefined;
  let marksRow: ((y: number) => void) | undefined;
  const sharedGloss = bakeHumanNailGloss(
    UNWRAP, OWNERS, NAIL, ROUGH, OIL, 0.4,
    (t, w, x): number => row.readPore(
      x, t, w, sharedLip.triangles[t] === 1 ? row.readLip(x, t, w, sharedLip) : 0, sharedPores,
    ),
    null,
    (t, w, x): number => sharedLip.triangles[t] === 1 ? row.readLip(x, t, w, sharedLip) : 0,
    row,
    (fn: (y: number) => void): void => { glossRow = fn; },
  );
  const sharedMarks: Uint8Array = bakeHumanSkinMarks(
    UNWRAP, OWNERS, MARKS, TINTS, sharedLip, sharedPores, null, null,
    row,
    (fn: (y: number) => void): void => { marksRow = fn; },
  );
  for (let y: number = 0; y < SIZE; ++y) {
    row.reset();
    glossRow!(y);
    marksRow!(y);
  }

  const lipTexels: number = OWNERS.filter((t: number): boolean => t === 0).length;
  // Unshared runs pore depth twice per texel and lip weight three times per lip texel.
  assert.equal(refPoreCount.calls, 2 * SIZE * SIZE);
  assert.equal(refLipCount.calls, 3 * lipTexels);
  // Shared evaluates each distinct (texel, weights, lip) exactly once across both passes.
  assert.equal(sharedPoreCount.calls, SIZE * SIZE);
  assert.equal(sharedLipCount.calls, lipTexels);
  // Output bytes match the unshared reference bit-for-bit.
  assert.deepEqual(sharedGloss.roughness, refGloss.roughness);
  assert.deepEqual(sharedGloss.strength, refGloss.strength);
  assert.deepEqual(sharedMarks, refMarks);
});

test("distinct lip inputs or signed zeros at the same texel recompute pore depth with byte-identical output", (): void => {
  const refLip = makeLip({ calls: 0 });
  const refPores = makePores({ calls: 0 });
  // Marks omits lip (as when pigmentation is omitted), while gloss still passes lip share.
  const refGloss = bakeHumanNailGloss(
    UNWRAP, OWNERS, NAIL, ROUGH, OIL, 0.4,
    (t, w): number => refPores.depth(t, w, refLip.triangles[t] === 1 ? refLip.weigh(t, w) : 0),
    null,
    (t, w): number => refLip.triangles[t] === 1 ? refLip.weigh(t, w) : 0,
  );
  const refMarks: Uint8Array = bakeHumanSkinMarks(UNWRAP, OWNERS, MARKS, TINTS, null, refPores);

  const sharedPoreCount: { calls: number } = { calls: 0 };
  const sharedLip = makeLip({ calls: 0 });
  const sharedPores = makePores(sharedPoreCount);
  const row: IHumanSkinTexelRow = prepareHumanSkinTexelRow(SIZE);
  let glossRow: ((y: number) => void) | undefined;
  let marksRow: ((y: number) => void) | undefined;
  const sharedGloss = bakeHumanNailGloss(
    UNWRAP, OWNERS, NAIL, ROUGH, OIL, 0.4,
    (t, w, x): number => row.readPore(
      x, t, w, sharedLip.triangles[t] === 1 ? row.readLip(x, t, w, sharedLip) : 0, sharedPores,
    ),
    null,
    (t, w, x): number => sharedLip.triangles[t] === 1 ? row.readLip(x, t, w, sharedLip) : 0,
    row,
    (fn: (y: number) => void): void => { glossRow = fn; },
  );
  const sharedMarks: Uint8Array = bakeHumanSkinMarks(
    UNWRAP, OWNERS, MARKS, TINTS, null, sharedPores, null, null,
    row,
    (fn: (y: number) => void): void => { marksRow = fn; },
  );
  for (let y: number = 0; y < SIZE; ++y) {
    row.reset();
    glossRow!(y);
    marksRow!(y);
  }

  const lipTexels: number = OWNERS.filter((t: number): boolean => t === 0).length;
  // Triangle 0 has distinct lip inputs (lip > 0 in gloss vs 0 in marks); triangle 1 shares lip = 0.
  assert.equal(sharedPoreCount.calls, SIZE * SIZE + lipTexels);
  assert.deepEqual(sharedGloss.roughness, refGloss.roughness);
  assert.deepEqual(sharedGloss.strength, refGloss.strength);
  assert.deepEqual(sharedMarks, refMarks);

  // Exact Object.is comparison distinguishes -0 from +0 and distinct weights at the same column.
  let directCalls: number = 0;
  const directPores: Pick<IHumanPoreTexels, "depth"> = {
    depth(_t: number, w: readonly [number, number, number], v: number): number {
      ++directCalls;
      return w[0] + v;
    },
  };
  row.reset();
  assert.equal(row.readPore(0, 0, [0.5, 0.25, 0.25], 0, directPores), 0.5);
  assert.equal(row.readPore(0, 0, [0.5, 0.25, 0.25], 0, directPores), 0.5);
  assert.equal(directCalls, 1);
  assert.equal(row.readPore(0, 0, [0.5, 0.25, 0.25], -0, directPores), 0.5);
  assert.equal(directCalls, 2);
  assert.equal(row.readPore(0, 0, [0.4, 0.35, 0.25], -0, directPores), 0.4);
  assert.equal(directCalls, 3);
});
