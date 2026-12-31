import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { AREA_QUADS } from "../../test/engine/AREA_QUADS";
import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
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

  test("keeps every published face within its stated bound when the tolerance equals that bound", () => {
    // Four inner controls 3 mm up over the affine 3 by 3 mm base: 3 (3 u (1 - u)) (3 v (1 - v)).
    const height = (u: number, v: number): number => 27 * u * (1 - u) * v * (1 - v);
    for (const size of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES) {
        const publish = (toleranceMm: number): IAutoMovieBicubicAtlasTessellation64.IChunk => {
          const chunks = [...tessellateBicubicAtlas64({
            ...input,
            controlsMm: plane.map((p, id) => turn([size * p[0], [5, 6, 9, 10].includes(id) ? 3 * size : 0, size * p[2]])),
            patches: [input.patches[0]!], toleranceMm, maxCells: 4096, maxVerticesPerChunk: 100_000,
          })];
          assert.equal(chunks.length, 1);
          return chunks[0]!;
        };
        const limit: number = publish(0.05 * size).counts.maxErrorBoundMm;
        const { positions, indices, counts } = publish(limit);
        assert.equal(counts.maxErrorBoundMm, limit);
        assert.equal(counts.retainedCoarseCells, 0);
        const corner = (index: number): AutoMovieVector3Tuple =>
          back([0, 1, 2].map((axis) => 1000 * positions[3 * index + axis]!) as AutoMovieVector3Tuple);
        for (let face: number = 0; face < indices.length; face += 3)
          for (const [x, y, z] of sampleSimplex([0, 1, 2].map((k) => corner(indices[face + k]!))))
            assert.ok(Math.abs(y - size * height(x / (3 * size), z / (3 * size))) <= limit + 1e-12 * size, `${y} at ${x}, ${z}`);
      }
  });

  test("omits exactly the faces whose published corners are collinear", () => {
    const publish = (corners: readonly Readonly<AutoMovieVector3Tuple>[]): IAutoMovieBicubicAtlasTessellation64.IChunk => {
      // The bilinear patch of the four corners, raised to a cubic both ways.
      const controlsMm = ids.map((id): AutoMovieVector3Tuple => {
        const [u, v] = [(id % 4) / 3, Math.floor(id / 4) / 3];
        const shares: number[] = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
        return [0, 1, 2].map((axis) => corners.reduce((sum, corner, k) => sum + shares[k]! * corner[axis]!, 0)) as AutoMovieVector3Tuple;
      });
      return [...tessellateBicubicAtlas64({ ...input, controlsMm, patches: [input.patches[0]!], toleranceMm: 10, maxCells: 1, maxVerticesPerChunk: 8 })][0]!;
    };
    const minute = publish(AREA_QUADS.minute);
    assert.deepEqual([minute.counts.triangles, minute.counts.omittedZeroAreaTriangles], [2, 0]);
    const collinear = publish(AREA_QUADS.collinear);
    assert.deepEqual([collinear.counts.triangles, collinear.counts.omittedZeroAreaTriangles], [0, 2]);
    // A rounded area would decide both the other way.
    const area = ({ positions }: IAutoMovieBicubicAtlasTessellation64.IChunk): number => {
      const corner = (k: number): AutoMovieVector3Tuple => [positions[3 * k]!, positions[3 * k + 1]!, positions[3 * k + 2]!];
      return Math.hypot(...contourStripOracle.normal([corner(0), corner(1), corner(2)]));
    };
    assert.equal(area(minute), 0);
    assert.ok(area(collinear) > 0);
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
