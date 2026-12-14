import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { tessellateBicubicAtlas64 } from "./tessellateBicubicAtlas64";

const ids: number[] = Array.from({ length: 16 }, (_: unknown, i: number): number => i);
const plane: AutoMovieVector3Tuple[] = ids.map((id: number): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)]);
const input: IAutoMovieBicubicAtlasTessellation64.IInput = {
  topologyDomain: "direct-address-admission",
  controlsMm: [...plane, ...plane],
  patches: [
    { id: "first", controlIds: ids },
    { id: "independent", controlIds: ids.map((id: number): number => id + 16) },
  ],
  toleranceMm: 0.01,
  maxCells: 2,
  maxVerticesPerChunk: 4,
};
const drain = (value: IAutoMovieBicubicAtlasTessellation64.IInput) => {
  const stream = tessellateBicubicAtlas64(value);
  const counts: Map<string, number> = new Map();
  let next = stream.next();
  while (!next.done) {
    counts.set(next.value.patch, (counts.get(next.value.patch) ?? 0) + next.value.indices.length);
    next = stream.next();
  }
  return { counts: value.patches.map(({ id }) => counts.get(id) ?? 0), summary: next.value };
};

describe("tessellateBicubicAtlas64", () => {
  test("streams two triangles per affine patch", () => {
    assert.deepEqual(drain(input).counts, [6, 6]);
  });

  test("returns each patch's coefficient grid only on request", () => {
    assert.equal(drain(input).summary.patchCoefficients, undefined);
    const kept = drain({ ...input, retainPatchCoefficients: true }).summary.patchCoefficients!;
    assert.deepEqual(kept.map((p) => p.patch), ["first", "independent"]);
    assert.deepEqual(kept[0]!.gridMm[3]![2], [2, 0, 3]);
  });

  test("certifies an affine patch without diagnostics and reports an overflowing derivative estimate", () => {
    const sheet = (x: number): IAutoMovieBicubicAtlasTessellation64.IInput => ({
      ...input,
      controlsMm: ids.map((id: number): AutoMovieVector3Tuple => [x, Math.floor(id / 4), id % 4]),
      patches: [{ id: "plane", controlIds: ids }],
      maxCells: 1,
    });
    assert.deepEqual(drain(sheet(0)).summary.diagnostics, []);
    assert.ok(drain(sheet(2 ** 1023)).summary.diagnostics.some((message: string): boolean => message.includes("overflowed tensor derivative estimate")));
  });

  test("refuses a nonpositive tolerance, cell budget, chunk size or vertex offset", () => {
    for (const policy of [{ toleranceMm: 0 }, { maxCells: 0 }, { maxVerticesPerChunk: 2 }, { vertexOffset: -1 }])
      assert.throws(() => drain({ ...input, ...policy }), /positive tolerance and atlas budgets/);
  });

  test("refuses an out-of-range patch address before the first chunk", () => {
    const invalid: IAutoMovieBicubicAtlasTessellation64.IInput = {
      ...input,
      patches: [{ id: "first", controlIds: [32, ...ids.slice(1)] }, input.patches[1]!],
    };
    assert.throws(() => tessellateBicubicAtlas64(invalid).next(), /must index the declared registry/);
  });

  test("refuses an out-of-range boundary owner before the first chunk", () => {
    const invalid: IAutoMovieBicubicAtlasTessellation64.IInput = {
      ...input,
      boundaryAuthorities: [{ id: "edge", controlIds: [32, 1, 2, 3] }],
      boundaryBindings: [{ patch: "first", side: 0, authority: "edge", start: 0, end: 1, normalFan: "face" }],
    };
    assert.throws(() => tessellateBicubicAtlas64(invalid).next(), /four valid controls/);
  });
});
