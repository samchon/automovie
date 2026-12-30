import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { ATLAS_SIDES } from "./ATLAS_SIDES";
import { bicubicAtlasPlan64 } from "./bicubicAtlasPlan64";
import * as registry from "./bicubicAtlasRegistry64";
import { tessellateBicubicAtlas64 } from "./tessellateBicubicAtlas64";

const ids: number[] = Array.from({ length: 16 }, (_: unknown, i: number): number => i);
const plane: AutoMovieVector3Tuple[] = ids.map((id: number): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)]);
const base: IAutoMovieBicubicAtlasTessellation64.IInput = {
  topologyDomain: "registry",
  controlsMm: [...plane, ...plane],
  patches: [
    { id: "first", controlIds: ids },
    { id: "independent", controlIds: ids.map((id: number): number => id + 16) },
  ],
  toleranceMm: 0.01,
  maxCells: 2,
  maxVerticesPerChunk: 4,
};
// A second plane beside the first, reusing its x = 3 control column as its own x = 3 column start.
const beside = (): IAutoMovieBicubicAtlasTessellation64.IInput => {
  const controls: AutoMovieVector3Tuple[] = [...plane];
  const second: number[] = [];
  for (let row: number = 0; row < 4; ++row)
    for (let column: number = 0; column < 4; ++column)
      if (column === 0) second.push(4 * row + 3);
      else {
        second.push(controls.length);
        controls.push([3 + column, 0, row]);
      }
  return { ...base, controlsMm: controls, patches: [{ id: "first", controlIds: ids }, { id: "second", controlIds: second }] };
};
const register = (input: IAutoMovieBicubicAtlasTessellation64.IInput) =>
  registry.bicubicAtlasRegistry64(input, bicubicAtlasPlan64(input, ATLAS_SIDES));

describe("bicubicAtlasRegistry64", () => {
  test("builds once per stream and releases boundary points after their last patch", () => {
    for (const input of [base, beside()]) {
      const build = vi.spyOn(registry, "bicubicAtlasRegistry64");
      try {
        const stream = tessellateBicubicAtlas64({ ...input, maxVerticesPerChunk: 8 });
        assert.equal(build.mock.calls.length, 0);
        const first = stream.next();
        assert.ok(!first.done && first.value.patch === "first");
        assert.equal(build.mock.calls.length, 1);
        const plan = build.mock.calls[0]![1];
        const registered = build.mock.results[0]!.value as ReturnType<typeof register>;
        const shared = input === base ? 0 : 2;
        assert.equal(registered.edges.size, shared ? 7 : 8);
        const initial = [...plan.fanVertices.keys()];
        assert.equal(initial.length, 4);
        assert.equal(initial.filter((key) => registered.lastUses.get(key) === 1).length, shared);
        const second = stream.next();
        assert.ok(!second.done && second.value.patch === input.patches[1]!.id);
        for (const key of initial) {
          const retained = registered.lastUses.get(key) === 1;
          assert.equal(plan.fanVertices.has(key), retained);
          assert.equal(plan.boundary.positions.has(key), retained);
        }
        assert.ok(stream.next().done);
        assert.equal(build.mock.calls.length, 1);
        assert.equal(plan.fanVertices.size, 0);
        assert.equal(plan.boundary.positions.size, 0);
      } finally {
        build.mockRestore();
      }
    }
  });

  test("registers four edges and four corner points for each independent patch", () => {
    const out = register(base);
    assert.equal(out.edges.size, 8);
    assert.equal(out.lastUses.size, 8);
    assert.deepEqual([...out.lastUses.values()].sort(), [0, 0, 0, 0, 1, 1, 1, 1]);
    assert.ok(out.patchEdges.every((edges) => edges.length === 4 && edges.every((e) => e !== undefined)));
    assert.equal(out.excessiveIncidence.size, 0);
    assert.equal(out.unprocessed.size, 0);
  });

  test("shares the edge and the two corners of a common control column", () => {
    const out = register(beside());
    assert.equal(out.edges.size, 7);
    assert.equal(out.lastUses.size, 6);
    // The two common corners stay in use until the second patch is emitted.
    assert.equal([...out.lastUses.values()].filter((last: number): boolean => last === 1).length, 4);
    // The first patch's right side is the second patch's left side.
    assert.equal(out.patchEdges[0]![1], out.patchEdges[1]![3]);
    assert.equal(out.excessiveIncidence.size, 0);
  });

  test("orders canonical phases by value", () => {
    const out = register(base);
    const [edge] = out.edges.values();
    const samples = [...edge!.samples];
    const sorted = [...samples].sort(out.comparePhase);
    assert.deepEqual(sorted.map((p) => p.value), [...samples.map((p) => p.value)].sort((a: number, b: number): number => a - b));
  });
});
