import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ATLAS_CORNERS } from "./ATLAS_CORNERS";
import { ATLAS_SIDES } from "./ATLAS_SIDES";
import { bicubicAtlasPlan64 } from "./bicubicAtlasPlan64";
import { bicubicAtlasRegistry64 } from "./bicubicAtlasRegistry64";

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
  bicubicAtlasRegistry64(input, bicubicAtlasPlan64(input, ATLAS_SIDES, ATLAS_CORNERS), ATLAS_SIDES, ATLAS_CORNERS);

describe("bicubicAtlasRegistry64", () => {
  test("registers four edges and corners for each independent patch", () => {
    const out = register(base);
    assert.equal(out.edges.size, 8);
    assert.equal(out.corners.size, 8);
    assert.ok(out.patchEdges.every((edges) => edges.length === 4 && edges.every((e) => e !== undefined)));
    assert.equal(out.excessiveIncidence.size, 0);
    assert.equal(out.unprocessed.size, 0);
  });

  test("shares the edge and the two corners of a common control column", () => {
    const out = register(beside());
    assert.equal(out.edges.size, 7);
    assert.equal(out.corners.size, 6);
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
