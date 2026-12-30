import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeWrap as W } from "./AutoMovieArchetypeWrap";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

const towel: W.IParams = {
  id: "towel", length: 0.9, width: 0.2, overlap: 0.1, courses: 2, ring: "waist",
  allowance: 0, origin: { x: 0, y: 0, z: 0.18 },
};

it("sews courses while keeping the ends free between buttons or ties", () => {
  for (const fastening of ["button", "tie", undefined] as const) {
    const cut = cutGarment(W.draft(undefined, { cut: { ...towel, fastening }, density: 0.31 }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.equal(cut.value.topology!.seams.length, 1);
    assert.equal(cut.value.topology!.rims.length, 1);
    assert.equal(cut.value.solids?.length ?? 0, fastening === "button" ? 2 : 0);
    assert.equal(cut.value.closures.length, fastening ? 2 : 0);
    for (const { left, right } of cut.value.closures) {
      assert.ok(nclose(right.point.x - left.point.x, 0.8, 1e-10));
      const round = AutoMovieGeometryMath.hypot(right.point.x - left.point.x, right.point.y - left.point.y);
      const girth = towel.length - towel.overlap;
      assert.ok(round >= girth * (1 - 1e-6) && round <= 1.2 * girth);
    }
    assert.equal(cut.value.placements["towel.1"]!.around, "waist");
  }
});

it("places one or three courses above a moved origin and sews only adjoining edges", () => {
  const origin = { x: 0.1, y: 0.3, z: 0.07 };
  for (const courses of [1, 3]) {
    const band = W.wrap({
      ...towel, id: "sash", ring: "trunk", origin, courses, length: 1.2, width: 0.08,
      overlap: 0.18, fastening: "tie", grain: { x: 0, y: 1 }, allowance: 0.005,
    });
    const cut = cutGarment(G.draft(undefined, { id: "stack", parts: [band], density: 0.25 }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { placements, topology, pattern, closures } = cut.value;
    assert.ok(topology);
    assert.equal(topology.seams.length, courses - 1);
    assert.equal(closures.length, courses);
    assert.equal(pattern.panels.length, courses);
    for (const [i, panel] of pattern.panels.entries()) {
      const placement = placements[panel.id]!;
      assert.equal(panel.id, `sash.${i}`);
      assert.deepEqual(panel.grain, { x: 0, y: 1 });
      assert.ok(panel.edges.every((e) => e.allowance === 0.005));
      assert.deepEqual(placement.translation, origin);
      assert.equal(placement.around, "trunk");
      assert.ok(nclose(placement.pivot.y, -i * 0.08, 1e-12));
      const pair = closures[i]!;
      assert.ok(nclose(pair.right.point.x - pair.left.point.x, 1.02, 1e-12));
    }
    for (const [i, seam] of topology.seams.entries())
      for (const [j, a] of seam.a.entries()) {
        const b = seam.b[j]!;
        assert.equal(topology.panels[a], `sash.${i}`);
        assert.equal(topology.panels[b], `sash.${i + 1}`);
        assert.equal(topology.particles[a], topology.particles[b]);
      }
  }
});

it("requires length outside the lap", () => {
  const cut = cutGarment(G.draft(undefined, {
    id: "bad", parts: [W.wrap({ ...towel, overlap: 0.9 })], density: 0.3,
  }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("towel.overlap")));
});

it("requires a whole number of courses", () => {
  const cut = cutGarment(W.draft(undefined, { density: 0.2, cut: { ...towel, courses: 1.5 } }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("courses")));
});
