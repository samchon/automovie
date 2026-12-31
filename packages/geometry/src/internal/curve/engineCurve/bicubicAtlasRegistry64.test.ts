import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { emit } from "../engineCurveBicubicAtlasEmit64/emit";
import { ATLAS_SIDES } from "./ATLAS_SIDES";
import { bicubicAtlasPlan64 } from "./bicubicAtlasPlan64";
import { bicubicAtlasRegistry64 } from "./bicubicAtlasRegistry64";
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
  bicubicAtlasRegistry64(input, bicubicAtlasPlan64(input, ATLAS_SIDES));

describe("bicubicAtlasRegistry64", () => {
  test("builds once per stream and releases boundary points after their last patch", () => {
    for (const [input, shared] of [[base, 0], [beside(), 2]] as const) {
      const chunked: IAutoMovieBicubicAtlasTessellation64.IInput = { ...input, maxVerticesPerChunk: 8 };
      const plan = bicubicAtlasPlan64(chunked, ATLAS_SIDES);
      const registered = bicubicAtlasRegistry64(chunked, plan);
      assert.equal(registered.edges.size, shared ? 7 : 8);
      const uses = new Map(registered.lastUses);
      const stream = emit(chunked, plan, registered);
      const first = stream.next();
      assert.ok(!first.done && first.value.patch === "first");
      // The consumer of the first patch finds only the corners that the second one still needs.
      const held: string[] = [...plan.fanVertices.keys()];
      assert.equal(held.length, shared);
      for (const [key, last] of uses)
        if (last === 0) {
          assert.ok(!plan.fanVertices.has(key));
          assert.ok(!plan.boundary.positions.has(key));
        }
      for (const key of held) assert.equal(uses.get(key), 1);
      const second = stream.next();
      assert.ok(!second.done && second.value.patch === input.patches[1]!.id);
      assert.equal(plan.fanVertices.size, 0);
      assert.equal(plan.boundary.positions.size, 0);
      assert.ok(stream.next().done);

      // Every stage reads the names of the patches. A whole stream reads them as often as its three stages do once.
      const reads = (run: (watched: IAutoMovieBicubicAtlasTessellation64.IInput) => unknown): number => {
        let count: number = 0;
        run({
          ...chunked,
          patches: chunked.patches.map((patch) => ({
            ...patch,
            get id(): string {
              ++count;
              return patch.id;
            },
          })),
        });
        return count;
      };
      const planning: number = reads((watched) => bicubicAtlasPlan64(watched, ATLAS_SIDES));
      const registering: number = reads((watched) => bicubicAtlasRegistry64(watched, bicubicAtlasPlan64(chunked, ATLAS_SIDES)));
      const emitting: number = reads((watched) => {
        const fresh = bicubicAtlasPlan64(chunked, ATLAS_SIDES);
        return [...emit(watched, fresh, bicubicAtlasRegistry64(chunked, fresh))];
      });
      assert.ok(registering > 0);
      // Nothing is built before the first chunk is asked for.
      assert.equal(reads((watched) => tessellateBicubicAtlas64(watched)), 0);
      const whole: number = reads((watched) => [...tessellateBicubicAtlas64(watched)]);
      assert.ok(whole <= planning + registering + emitting, `${whole} of ${planning}, ${registering} and ${emitting}`);
    }

    // A patch in two chunks keeps the three points of its first triangle for the second one.
    const plan = bicubicAtlasPlan64(base, ATLAS_SIDES);
    const sizes: number[] = [];
    const stream = emit(base, plan, bicubicAtlasRegistry64(base, plan));
    while (!stream.next().done) sizes.push(plan.fanVertices.size);
    assert.deepEqual(sizes, [3, 0, 3, 0]);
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

  test("joins one whole side to two half intervals, in either direction, at the phases of all three", () => {
    const sheet = (x0: number, x1: number, z0: number): AutoMovieVector3Tuple[] =>
      ids.map((id: number): AutoMovieVector3Tuple => [x0 + ((x1 - x0) * (id % 4)) / 3, 0, z0 + Math.floor(id / 4)]);
    const side = (patch: string, at: 0 | 2, start: number, end: number): IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding => ({
      patch, side: at, authority: "seam", start, end, normalFan: "face",
    });
    for (const [start, end] of [[0.5, 1], [1, 0.5]] as const) {
      // The seam runs along z = 0 from x = 0 to 3, under the last row of the whole patch and the first rows of the halves.
      const input: IAutoMovieBicubicAtlasTessellation64.IInput = {
        ...base,
        controlsMm: [...sheet(0, 3, -3), ...sheet(0, 1.5, 0), ...sheet(3 * start, 3 * end, 0), ...sheet(0, 1.5, 0)],
        patches: ["whole", "first", "second"].map((id, k) => ({ id, controlIds: ids.map((control) => control + 16 * k) })),
        maxCells: 8,
        maxVerticesPerChunk: 8,
        boundaryAuthorities: [{ id: "seam", controlIds: [12, 13, 14, 15] }],
        boundaryBindings: [side("whole", 2, 0, 1), side("first", 0, 0, 0.5), side("second", 0, start, end)],
      };
      const plan = bicubicAtlasPlan64(input, ATLAS_SIDES);
      const out = bicubicAtlasRegistry64(input, plan);
      // Three free sides for each patch, and the seam.
      assert.equal(out.edges.size, 10);
      const seam = out.edges.get("seam")!;
      assert.deepEqual([seam.incidents.map((use) => use.patch), seam.samples.map((phase) => phase.value)], [[0, 1, 2], [0, 0.5, 1]]);
      // Each point stays until the last patch that touches it, and no part of the seam has three owners.
      const last = seam.samples.map((phase) => out.lastUses.get(plan.boundary.root(`authority:seam:${phase.key}`)));
      assert.deepEqual(last, [1, 2, 2]);
      assert.equal(out.excessiveIncidence.size, 0);
      // The whole patch takes the middle point too, so all three publish one vertex there.
      const chunks = [...tessellateBicubicAtlas64(input)];
      assert.deepEqual(chunks.map((chunk) => chunk.counts.triangles), [3, 2, 2]);
      const [whole] = chunks;
      const middle: number = [0, 1, 2, 3, 4].findIndex((k) => whole!.positions[3 * k] === 1.5 * 0.001);
      assert.deepEqual(whole!.positions.slice(3 * middle, 3 * middle + 3), [1.5 * 0.001, 0, 0]);
      for (const { indices } of chunks) assert.ok(indices.includes(whole!.vertexStart + middle));
      // A third owner of the first half is told.
      const crowded = register({
        ...input,
        patches: [...input.patches, { id: "extra", controlIds: ids.map((control) => control + 48) }],
        boundaryBindings: [...input.boundaryBindings!, side("extra", 0, 0, 0.5)],
      });
      assert.deepEqual([...crowded.excessiveIncidence], ["seam"]);
    }
  });

  test("orders canonical phases by value", () => {
    const out = register(base);
    const [edge] = out.edges.values();
    const samples = [...edge!.samples];
    const sorted = [...samples].sort(out.comparePhase);
    assert.deepEqual(sorted.map((p) => p.value), [...samples.map((p) => p.value)].sort((a: number, b: number): number => a - b));
  });
});
