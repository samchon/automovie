import assert from "node:assert/strict";
import { test } from "vitest";

import { listTestLofts } from "../test/loft-solid/listTestLofts";
import type { ILoftSolid } from "./ILoftSolid";
import { prepareLoftSearch } from "./prepareLoftSearch";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { prepareLoftTriangleCoeffs } from "./prepareLoftTriangleCoeffs";
import { projectLoftSections } from "./projectLoftSections";
import { readLoftSolid } from "./readLoftSolid";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

test("the winding and projection tables read the same corners once before measuring leaf radii", () => {
  for (const count of [4, 8]) {
    let reads: number = 0;
    const positions: Float64Array = new Proxy(Float64Array.of(0, 0, 0, 3, 0, 0, 0, 4, 0), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const triangles = Int32Array.from({ length: 3 * count }, (_, i) => i % 3);
    const nodes = Int32Array.of(1, 2, 0, -count / 2, count / 2, -count / 2);
    const areas = new Float64Array(3);
    const terms = new Float64Array(16 * count);
    const winding = sumTriangleDipoles(positions, triangles, nodes, areas, terms);
    const budget: number = 18 * count;
    assert.equal(reads, budget);
    const radius: number = Math.sqrt(1 + (4 - 4 / 3) ** 2);
    for (const [i, multiplicity] of [count, count / 2, count / 2].entries()) {
      assert.equal(areas[i], 6 * multiplicity);
      assert.deepEqual(Array.from(winding.subarray(7 * i, 7 * i + 7)), [0, 0, 6 * multiplicity, 1, 4 / 3, 0, radius]);
    }
    for (let i: number = 0; i < count; ++i)
      assert.deepEqual(Array.from(terms.subarray(16 * i, 16 * i + 16)),
        [0, 0, 0, 3, 0, 0, 0, 4, 0, 9, 0, 16, 144, 25, 9, 0]);
    reads = 0;
    assert.deepEqual(sumTriangleDipoles(positions, triangles, nodes), winding);
    assert.deepEqual(prepareLoftTriangleCoeffs(positions, triangles), terms);
    assert.ok(reads > budget);
  }
});

test("section misses need no distance tables and the first search shares its tables with later probes", () => {
  for (const { sketch } of listTestLofts(1)) {
    const grid: ILoftSolid = prepareLoftSolid(sketch, false, true);
    let reads: number = 0;
    const positions: Float64Array = new Proxy(grid.positions, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const { detail, normals, charts, period, rise, triangles, nodes, bounds, sections } = grid;
    const input = { detail, positions, normals, charts, period, rise, triangles, nodes, bounds };
    const eager: ILoftSolid = prepareLoftSearch(input);
    const cost: number = reads;
    assert.ok(cost > 0);
    reads = 0;
    const solid: ILoftSolid = prepareLoftSearch({ ...input, sections });
    const part = { type: "part", name: "body", solid, frame: null, root: 0 } as const;
    const y: number = bounds[4]! + rise + 10;
    assert.deepEqual(projectLoftSections(part, null, [0, y, 0], [1, 0, 0]), { boundaries: [], ambiguous: false });
    assert.equal(readLoftSolid(part, 0, y, 0, 1), null);
    assert.equal(reads, 0);
    const before = readLoftSolid({ ...part, solid: eager }, 0, y, 0);
    const probe: number = reads;
    reads = 0;
    assert.deepEqual(readLoftSolid(part, 0, y, 0), before);
    assert.equal(reads, cost + probe);
    reads = 0;
    assert.deepEqual(solid.dipoles, eager.dipoles);
    assert.deepEqual(solid.nodeSlabs, eager.nodeSlabs);
    assert.deepEqual(solid.triangleCoeffs, eager.triangleCoeffs);
    assert.deepEqual(solid.triangleCoeffs, prepareLoftTriangleCoeffs(grid.positions, triangles));
    assert.deepEqual(readLoftSolid(part, 0, y, 0), before);
    assert.equal(reads, probe);
  }
});
