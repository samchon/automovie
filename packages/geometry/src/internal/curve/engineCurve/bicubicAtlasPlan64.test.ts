import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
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
const plan = (value: IAutoMovieBicubicAtlasTessellation64.IInput) => bicubicAtlasPlan64(value, ATLAS_SIDES);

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
    const area: number = cells.reduce((sum: number, c): number => sum + (c.u1 - c.u0) * (c.v1 - c.v0), 0);
    assert.equal(area, 1);
  });

  test("keeps every triangle within the tolerance of a bump, in any direction and size", () => {
    // Four inner controls 3 mm up over the affine 3 by 3 mm base: 3 (3 u (1 - u)) (3 v (1 - v)).
    const height = (u: number, v: number): number => 27 * u * (1 - u) * v * (1 - v);
    for (const size of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES) {
        const toleranceMm: number = 0.05 * size;
        const controlsMm: AutoMovieVector3Tuple[] = plane.map((p, id) =>
          turn([size * p[0], [5, 6, 9, 10].includes(id) ? 3 * size : 0, size * p[2]]));
        const { cells, diagnostics } = plan({ ...input, controlsMm, patches: [input.patches[0]!], toleranceMm, maxCells: 4096 }).plans[0]!;
        assert.deepEqual(diagnostics, []);
        for (const cell of cells) {
          const corner = (row: 0 | 3, column: 0 | 3): AutoMovieVector3Tuple => back(cell.grid[row]![column]!);
          const [a, b, c, d] = [corner(0, 0), corner(0, 3), corner(3, 3), corner(3, 0)];
          for (const [p, u, v] of [[a, cell.u0, cell.v0], [b, cell.u1, cell.v0], [c, cell.u1, cell.v1], [d, cell.u0, cell.v1]] as const) {
            const expected: AutoMovieVector3Tuple = [3 * size * u, size * height(u, v), 3 * size * v];
            assert.ok(p.every((value, axis) => Math.abs(value - expected[axis]!) <= 1e-12 * size), `${p} at ${u}, ${v}`);
          }
          for (const triangle of [[a, b, c], [a, c, d]])
            for (const [x, y, z] of sampleSimplex(triangle))
              assert.ok(Math.abs(y - size * height(x / (3 * size), z / (3 * size))) <= toleranceMm + 1e-12 * size, `${y} at ${x}, ${z}`);
        }
      }
  });

  test("reports no error for a flat patch at any place, and never accepts a curved one below its rounding", () => {
    for (const offset of [0, 2 ** 40, -(2 ** 50)]) {
      const { cells, diagnostics } = plan({
        ...input, controlsMm: plane.map(([x, y, z]) => [x + offset, y + offset, z + offset]), patches: [input.patches[0]!], toleranceMm: 1e-12, maxCells: 1,
      }).plans[0]!;
      assert.deepEqual([cells.map((cell) => cell.error), diagnostics], [[0], []], `offset ${offset}`);
    }
    // Coordinates near 2^40 are stored to 1.2e-4, and the many steps of a corner need far more than that.
    const bump = (offset: number): AutoMovieVector3Tuple[] =>
      plane.map(([x, , z], id) => [x + offset, ([5, 6, 9, 10].includes(id) ? 3 : 0) + offset, z + offset]);
    const near = plan({ ...input, controlsMm: bump(0), patches: [input.patches[0]!], toleranceMm: 0.01, maxCells: 4096 }).plans[0]!;
    assert.deepEqual(near.diagnostics, []);
    const far = plan({ ...input, controlsMm: bump(2 ** 40), patches: [input.patches[0]!], toleranceMm: 0.01, maxCells: 64 }).plans[0]!;
    assert.deepEqual(far.cells, []);
    assert.equal(far.diagnostics.length, 64);
    for (const reason of far.diagnostics) assert.match(reason, /^resource-unprocessed: cell \[/);
  });

  test("restricts each side of a patch once, whether its curve is stated or its own", () => {
    for (const stated of [0, 1, 4] as const) {
      // Each authority spans twice the side, so its first half restores the plane.
      const controlsMm: AutoMovieVector3Tuple[] = [...plane];
      const reads: [number, number][] = [];
      const sides = ([0, 1, 2, 3] as const).slice(0, stated);
      const boundaryBindings: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding[] = sides.map((side) => {
        const slots = ATLAS_SIDES[side]!;
        const [x, , z] = plane[slots[0]!]!;
        for (const slot of slots) {
          const point = plane[slot]!;
          controlsMm.push([2 * point[0] - x, 0, 2 * point[2] - z]);
        }
        const count: [number, number] = [0, 0];
        reads.push(count);
        return {
          patch: "first", side, authority: `edge-${side}`, normalFan: "face",
          get start(): number { ++count[0]; return 0; },
          get end(): number { ++count[1]; return 0.5; },
        };
      });
      const out = plan({
        ...input, controlsMm, patches: [input.patches[0]!], boundaryBindings,
        boundaryAuthorities: sides.map((side) => {
          const at: number = 16 + 4 * side;
          return { id: `edge-${side}`, controlIds: [at, at + 1, at + 2, at + 3] };
        }),
      });
      assert.deepEqual(out.plans[0]!.grid.flat(), plane);
      assert.deepEqual(out.plans[0]!.diagnostics, []);
      assert.equal(out.boundary.bindings.size, 4);
      for (const binding of boundaryBindings) {
        const count = reads[binding.side]!;
        // Per endpoint, two phases, two ordered limits, direction, grouping and two planned corners.
        assert.ok(count.every((n) => n <= 8), `side ${binding.side} read ${count}`);
        const repeated = AutoMovieGeometryBernsteinSubdivision64.restrict(
          out.boundary.curves.get(binding.authority)!,
          Math.min(binding.start, binding.end),
          Math.max(binding.start, binding.end),
        );
        assert.deepEqual(repeated, ATLAS_SIDES[binding.side]!.map((slot) => plane[slot]));
        assert.ok(count.every((n) => n > 8));
      }
    }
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
