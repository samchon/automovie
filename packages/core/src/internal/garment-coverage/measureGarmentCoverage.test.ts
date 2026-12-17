import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreGarmentCoverage as Coverage } from "../../garment/AutoMovieCoreGarmentCoverage";
import { measureGarmentOpenings } from "./measureGarmentOpenings";

const patch: Coverage.IRequest = {
  wearer: { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], joints: {} },
  faces: [0],
  topology: {
    flat: [0, 1].flatMap(() => [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }]),
    panels: ["left", "left", "left", "right", "right", "right"],
    particles: [0, 1, 2, 1, 3, 2],
    indices: [0, 1, 2, 3, 4, 5],
    masses: [1, 1, 1, 1], seams: [], rims: [],
  },
  positions: [0, 0, 0.1, 0.5, 0, 0.1, 0, 1, 0.1, 1, 0, 0.1],
  minimum: 0.05, maximum: 0.15, budget: 8,
};

function measure(request: Coverage.IRequest): Coverage.IReport {
  const result = Coverage.measure(request);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("an attached panel must cover the inset corner or quadrilateral between samples", () => {
  const request = {
    wearer: patch.wearer, faces: [0], indices: [0, 1, 2],
    positions: [0, 0, 0.1, 0.5, 0, 0.1, 0, 0.5, 0.1],
    minimum: 0.05, maximum: 0.15, budget: 8,
  };
  for (const [inside, required, uncovered] of [
    [[1, -1, -1], 0.125, 0], [[-1, 1, 1], 0.375, 0.375], [[0, 1, -1], 0.25, 0.1875],
  ] as const) {
    const result = Coverage.measureAttached({ ...request, inside });
    assert.ok(result.success);
    assert.ok(nclose(result.value.required, required, 1e-14));
    assert.ok(nclose(result.value.uncovered, uncovered, 1e-14));
    assert.equal(result.value.unresolved, 0);
  }
  for (const inside of [[0, 0, 0], [1], [1, Infinity, 0]])
    assert.ok(!Coverage.measureAttached({ ...request, inside }).success);
  // Only x >= 3/4 belongs to this region. The panel encloses an
  // origin-based sample (7/12, 1/12) but misses the entire patch.
  const away = Coverage.measureAttached({ ...request, inside: [-3, 1, -3],
    positions: [0.4, -0.08, 0.1, 0.72, -0.08, 0.1, 0.5, 0.4, 0.1] });
  assert.ok(away.success && nclose(away.value.uncovered, 1/32, 1e-14));
});

test("clipping a shared slope beyond the patch leaves no opening in either chart order", () => {
  const face = [[0,0], [1,0], [0,1]];
  for (const spacing of [0.01, 0.03, 0.07, 0.1, 0.11, 0.16, 0.17]) {
    const a = [-1.1,-1.3,0.1];
    const b = [2.1,-1.3,0.1];
    const c = [-1.1,2.2-spacing,0.8];
    const d = [2.1,2.2,0.1];
    // On x >= 0 the weight of c is at most 2.1/3.2. Even the
    // steepest ray therefore reaches the sheet before z = 0.68.
    for (const order of [[[a,b,c],[b,d,c]], [[b,d,c],[a,b,c]]])
      assert.deepEqual(measureGarmentOpenings(face, order, 0.05, 0.68, 20, 0),
        { uncovered: 0, unresolved: 0, width: 0 });
  }
});

test("an oblique interior seam covers a patch but a narrow physical slit remains measurable", () => {
  const wearer = { ...patch.wearer, positions: [0.12, 0.21, 0, 0.54, 0.29, 0, 0.17, 0.67, 0] };
  const shared = { ...patch, wearer };
  assert.equal(measure(shared).first, null);
  const topology = { ...patch.topology, particles: [0, 1, 2, 4, 3, 5], masses: [1, 1, 1, 1, 1, 1] };
  const gap = measure({ ...shared, topology, positions: [
    ...Array.from(shared.positions), 0.5000001, 0, 0.1, 0.0000001, 1, 0.1,
  ] });
  assert.ok(gap.uncovered > 0 && gap.unresolved === 0);
  assert.ok(gap.gaps[0]!.width > 0 && gap.gaps[0]!.width <= 1e-7);
});

test("a sewn edge joins two charts without duplicating overlap or hiding an opening", () => {
  const covered = measure(patch);
  assert.equal(covered.first, null);
  assert.ok(nclose(covered.required, 0.5, 1e-14));
  assert.equal(covered.uncovered + covered.unresolved, 0);
  const left = measure({ ...patch, panels: ["left"] });
  assert.ok(nclose(left.uncovered, 0.25, 1e-14));
  assert.equal(left.first, 0);
  const duplicate = measure({ ...patch, topology: { ...patch.topology, particles: [0, 1, 2, 0, 1, 2] } });
  assert.ok(nclose(duplicate.uncovered, 0.25, 1e-14));
  const reversed = measure({ ...patch, topology: { ...patch.topology, indices: [0, 2, 1, 3, 5, 4] } });
  assert.ok(nclose(reversed.uncovered, 0.5, 1e-14));
});

test("a sloping layer contributes only the strip within both gap bounds", () => {
  // z = x, so the area between x = 1/4 and x = 3/4 is exactly 1/4.
  const report = measure({ ...patch, minimum: 0.25, maximum: 0.75,
    positions: [0, 0, 0, 0.5, 0, 0.5, 0, 1, 0, 1, 0, 1] });
  assert.ok(nclose(report.uncovered, 0.25, 1e-14));
  assert.equal(report.unresolved, 0);
});

test("an interior patch leaves a measurable annulus or an unresolved face on fragment exhaustion", () => {
  const inset = { ...patch, panels: ["left"],
    positions: [0.125, 0.125, 0.1, 0.375, 0.125, 0.1, 0.125, 0.375, 0.1, 1, 0, 0.1] };
  assert.ok(nclose(measure(inset).uncovered, 0.5 - 1 / 32, 1e-14));
  const short = measure({ ...inset, budget: 1 });
  assert.equal(short.uncovered, 0);
  assert.ok(nclose(short.unresolved, 0.5, 1e-14));
  assert.equal(short.first, 0);
  const refined = measure({ ...inset, budget: 1, refinements: 64 });
  assert.ok(refined.unresolved < short.unresolved);
  assert.ok(refined.uncovered <= 0.5 - 1 / 32);
  assert.ok(refined.uncovered + refined.unresolved >= 0.5 - 1 / 32);
  assert.ok(!Coverage.measure({ ...inset, faces: [0, 0] }).success);
});

test("an ordered stack needs the right panels and cannot hide an inverted fold behind them", () => {
  const inner = { ...patch, panels: ["left", "right"] };
  const outer = { ...inner, minimum: 0.2, maximum: 0.4,
    positions: [0, 0, 0.3, 0.5, 0, 0.3, 0, 1, 0.3, 1, 0, 0.3] };
  function check(...layers: Coverage.ILayer[]): boolean {
    return Coverage.qualify({ wearer: patch.wearer, faces: [0], budget: 16, layers }).success;
  }
  assert.ok(check(inner, outer));
  assert.ok(!check(outer, inner));
  assert.ok(!check(inner, { ...outer, panels: ["left"] }));
  assert.ok(!check(inner, { ...outer, panels: [] }));
  assert.ok(!check({ ...inner, positions: outer.positions }, { ...outer, positions: inner.positions }));
  const topology = {
    ...patch.topology,
    indices: [...patch.topology.indices, 6, 8, 7],
    flat: [...patch.topology.flat, ...patch.topology.flat.slice(0, 3)],
    particles: [...patch.topology.particles, 4, 5, 6],
    panels: [...patch.topology.panels, "back", "back", "back"],
    masses: [...patch.topology.masses, 1, 1, 1],
  };
  const folded = { ...outer, topology, positions: [...outer.positions, 0, 0, 0.08, 0.5, 0, 0.08, 0, 1, 0.08] };
  assert.equal(measure(folded).first, null);
  assert.ok(!check(inner, folded));
  const escaping = { ...inner, topology, positions: [...Array.from(inner.positions), 0, 0, 0.8, 0.5, 0, 0.8, 0, 1, 0.8] };
  assert.ok(!check(escaping, outer));
  const sloped = { ...inner, maximum: 0.5,
    positions: [0, 0, 0.1, 0.5, 0, 0.2, 0, 1, 0.1, 1, 0, 0.3] };
  const coat = { ...sloped, positions: sloped.positions.map((x, i) => i % 3 === 2 ? x + 0.025 : x) };
  assert.ok(check(sloped, coat));
  assert.ok(!check(coat, sloped));
  assert.ok(!check(sloped, { ...coat, positions: [...coat.positions.slice(0, 11), 0.275] }));
});

test("each face across a bent patch casts along its own normal up to an authored opening", () => {
  const wearer = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0],
    indices: [0, 1, 2, 0, 2, 3, 0, 4, 1], joints: {},
  };
  const topology = { ...patch.topology, particles: [0, 1, 2, 3, 4, 5], masses: [1, 1, 1, 1, 1, 1] };
  const request = { ...patch, wearer, topology, faces: [0, 1],
    positions: [0, 0, 0.1, 1, 0, 0.1, 0, 1, 0.1, 0.1, 0, 0, 0.1, 1, 0, 0.1, 0, 1] };
  assert.equal(measure(request).first, null);
  assert.equal(measure({ ...request, faces: [0, 1, 2] }).uncovered, 0.5);
  const reversed = { ...topology, indices: [0, 2, 1, 3, 5, 4] };
  assert.equal(measure({ ...request, topology: reversed }).uncovered, 1);
});
