import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ATLAS_CORNERS } from "./ATLAS_CORNERS";
import { ATLAS_SIDES } from "./ATLAS_SIDES";
import { bicubicAtlasPlan64 } from "./bicubicAtlasPlan64";

const ids: number[] = Array.from({ length: 16 }, (_: unknown, i: number): number => i);
// The affine 3 by 3 mm plane y = 0, its controls at the integer grid.
const plane: AutoMovieVector3Tuple[] = ids.map((id: number): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)]);
const input: IAutoMovieBicubicAtlasTessellation64.IInput = {
  topologyDomain: "plan",
  controlsMm: [...plane, ...plane],
  patches: [
    { id: "first", controlIds: ids },
    { id: "independent", controlIds: ids.map((id: number): number => id + 16) },
  ],
  toleranceMm: 0.01,
  maxCells: 2,
  maxVerticesPerChunk: 4,
};
const plan = (value: IAutoMovieBicubicAtlasTessellation64.IInput) => bicubicAtlasPlan64(value, ATLAS_SIDES, ATLAS_CORNERS);

describe("bicubicAtlasPlan64", () => {
  test("plans one whole cell per affine patch and keeps its controls", () => {
    const out = plan(input);
    assert.deepEqual(
      out.plans.map((p) => p.cells.map((c) => [c.u0, c.u1, c.v0, c.v1])),
      [[[0, 1, 0, 1]], [[0, 1, 0, 1]]],
    );
    assert.deepEqual(out.plans.map((p) => p.diagnostics), [[], []]);
    assert.deepEqual(out.plans[0]!.grid[2]![1], [1, 0, 2]);
  });

  test("subdivides a curved patch into cells that tile the unit chart", () => {
    // Lift the four inner controls 3 mm: a bump far from its chord plane.
    const bump: AutoMovieVector3Tuple[] = plane.map((p: AutoMovieVector3Tuple, id: number): AutoMovieVector3Tuple =>
      [5, 6, 9, 10].includes(id) ? [p[0], 3, p[2]] : p,
    );
    const out = plan({ ...input, controlsMm: bump, patches: [input.patches[0]!], maxCells: 4096 });
    const cells = out.plans[0]!.cells;
    assert.ok(cells.length > 1, `${cells.length}`);
    const area: number = cells.reduce((sum: number, c): number => sum + (c.u1 - c.u0) * (c.v1 - c.v0), 0);
    assert.equal(area, 1);
  });

  test("gives a patch past the cell budget no root cell", () => {
    const out = plan({ ...input, maxCells: 1 });
    assert.equal(out.plans[0]!.cells.length, 1);
    assert.deepEqual(out.plans[1]!.cells, []);
    assert.deepEqual(out.plans[1]!.diagnostics, ["resource-unprocessed: no atlas root cell slot"]);
  });

  test("refuses missing domains, tolerances and budgets", () => {
    for (const bad of [
      { topologyDomain: " " },
      { toleranceMm: 0 },
      { maxCells: 0 },
      { maxVerticesPerChunk: 2 },
      { vertexOffset: -1 },
    ])
      assert.throws(() => plan({ ...input, ...bad }), /A physical domain, positive tolerance and atlas budgets are required/);
  });

  test("refuses unnamed, repeated or incomplete patches", () => {
    for (const patches of [
      [{ id: " ", controlIds: ids }],
      [input.patches[0]!, { ...input.patches[1]!, id: "first" }],
      [{ id: "short", controlIds: ids.slice(1) }],
    ])
      assert.throws(() => plan({ ...input, patches }), /Unique named bicubic patches with sixteen control IDs required/);
  });

  test("refuses a control address outside the registry", () => {
    for (const id of [-1, 32])
      assert.throws(
        () => plan({ ...input, patches: [{ id: "first", controlIds: [id, ...ids.slice(1)] }] }),
        /A patch control ID must index the declared registry/,
      );
  });
});
