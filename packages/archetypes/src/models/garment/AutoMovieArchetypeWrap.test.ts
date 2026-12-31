import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeWrap } from "./AutoMovieArchetypeWrap";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

const towel: AutoMovieArchetypeWrap.IParams = {
  id: "towel", length: 0.9, width: 0.2, overlap: 0.1, courses: 2, ring: "waist",
  allowance: 0, origin: { x: 0, y: 0, z: 0.18 },
};

it("sews courses while keeping the ends free between buttons or ties", () => {
  for (const fastening of ["button", "tie", undefined] as const) {
    const cut = cutGarment(AutoMovieArchetypeWrap.draft(undefined, { cut: { ...towel, fastening }, density: 0.31 }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.equal(cut.value.topology!.seams.length, 1);
    assert.equal(cut.value.topology!.rims.length, 1);
    assert.equal(cut.value.solids?.length ?? 0, fastening === "button" ? 2 : 0);
    assert.equal(cut.value.closures.length, fastening ? 2 : 0);
    const buttons = fastening === "button" ? ["towel.0.button", "towel.1.button"] : [];
    assert.deepEqual(cut.value.sites.map(({ id }) => id), buttons);
    assert.deepEqual((cut.value.solids ?? []).map(({ site }) => site), buttons);
    assert.deepEqual([...new Set(cut.value.topology!.rims[0]!.names)].sort(),
      ["towel.bottom", "towel.end", "towel.start", "towel.top"]);
    for (const [i, { id, left, right }] of cut.value.closures.entries()) {
      assert.equal(id, `towel.${i}.${fastening}`);
      assert.equal(left.panel, `towel.${i}`);
      assert.equal(right.panel, `towel.${i}`);
      const pair = cut.value.topology!.closures!.find((closure) => closure.id === id);
      assert.ok(pair);
      const { particles } = cut.value.topology!;
      assert.notEqual(particles[pair.left], particles[pair.right]);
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
    const band = AutoMovieArchetypeWrap.wrap({
      ...towel, id: "sash", ring: "trunk", origin, courses, length: 1.2, width: 0.08,
      overlap: 0.18, fastening: "tie", grain: { x: 0, y: 1 }, allowance: 0.005,
    });
    const expanded = AutoMovieCompiler.expandGarmentGroups(band);
    assert.ok(expanded.success, expanded.success ? "" : JSON.stringify(expanded.errors));
    const { ports } = expanded.value;
    assert.ok(ports);
    assert.deepEqual(ports.bottom!.runs.map(({ piece, run }) => [piece, run]), [["sash.0", "bottom"]]);
    assert.deepEqual(ports.top!.runs.map(({ piece, run }) => [piece, run]), [[`sash.${courses - 1}`, "top"]]);
    const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "stack", parts: [band], density: 0.25 }));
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
      assert.deepEqual(ports[`start.${i}`]!.runs.map(({ piece, run }) => [piece, run]), [[panel.id, "left"]]);
      assert.deepEqual(ports[`end.${i}`]!.runs.map(({ piece, run }) => [piece, run]), [[panel.id, "right"]]);
      assert.equal(pair.id, `sash.${i}.tie`);
      assert.equal(pair.left.panel, panel.id);
      assert.equal(pair.right.panel, panel.id);
      assert.ok(nclose(pair.left.point.x, 0.09, 1e-12));
      assert.ok(nclose(pair.left.point.y, 0.04, 1e-12));
      assert.ok(nclose(pair.right.point.y, 0.04, 1e-12));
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

it("sews two scoped wraps through their public ends", () => {
  const part = AutoMovieArchetypeWrap.wrap({ ...towel, fastening: "button" });
  const lower = AutoMovieArchetypeGarment.block({ id: "lower", part });
  const upper = AutoMovieArchetypeGarment.block({ id: "upper", part });
  const a = AutoMovieCompiler.expandGarmentGroups(lower);
  const b = AutoMovieCompiler.expandGarmentGroups(upper);
  assert.ok(a.success && b.success);
  const top = a.value.ports!.top!;
  const bottom = b.value.ports!.bottom!;
  assert.deepEqual(top.runs.map(({ piece, run }) => [piece, run]), [["lower.towel.1", "lower.top"]]);
  assert.deepEqual(bottom.runs.map(({ piece, run }) => [piece, run]), [["upper.towel.0", "upper.bottom"]]);
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "wide", density: 0.31,
    parts: [lower, upper, AutoMovieArchetypeGarment.join({ id: "middle", a: top, b: bottom })],
    // Both wraps are free by default. The two facing runs belong to the join.
    groups: [{
      count: { name: "courses", value: towel.courses, least: 1, reason: "each wrap has courses" },
      index: "i",
      atLast: { openings: { "lower.towel.{i}": { "lower.top": null } } },
      atFirst: { openings: { "upper.towel.{i}": { "upper.bottom": null } } },
    }],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const expected = ["lower.towel.0", "lower.towel.1", "upper.towel.0", "upper.towel.1"];
  assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id), expected);
  assert.deepEqual(cut.value.sites.map(({ id }) => id), expected.map((id) => `${id}.button`));
  assert.deepEqual(cut.value.solids!.map(({ site }) => site), expected.map((id) => `${id}.button`));
  assert.equal(cut.value.topology!.seams.length, 3);
  assert.equal(cut.value.topology!.rims.length, 1);
});

it("requires length outside the lap", () => {
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "bad", parts: [AutoMovieArchetypeWrap.wrap({ ...towel, overlap: 0.9 })], density: 0.3,
  }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("towel.overlap")));
});

it("requires a whole number of courses", () => {
  for (const courses of [1.5, 0, 2 ** 32]) {
    const draft = AutoMovieArchetypeWrap.draft(undefined, { density: 0.2, cut: { ...towel, courses, fastening: courses === 1.5 ? undefined : "button" } });
    assert.deepEqual(draft.pieces, []);
    assert.deepEqual(draft.seams, []);
    assert.deepEqual(draft.closures, []);
    assert.deepEqual(draft.sites, []);
    assert.deepEqual(draft.solids, []);
    const expanded = AutoMovieCompiler.expandGarmentGroups(draft);
    assert.ok(!expanded.success && expanded.errors.some((e) => e.value === courses));
    assert.deepEqual(expanded.value.pieces, []);
    assert.deepEqual(expanded.value.seams, []);
    assert.deepEqual(expanded.value.closures, []);
    assert.deepEqual(expanded.value.sites, []);
    assert.deepEqual(expanded.value.solids, []);
    const cut = cutGarment(draft);
    assert.ok(!cut.success && cut.errors.some((e) => e.path === "$.towel.courses" && e.value === courses));
  }
});
