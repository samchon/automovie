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
