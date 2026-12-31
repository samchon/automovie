import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeFootwear } from "./AutoMovieArchetypeFootwear";
import { AutoMovieArchetypeGarmentFabric } from "../../primitives/garment/AutoMovieArchetypeGarmentFabric";
import { AutoMovieArchetypeGarmentClosure } from "../../primitives/garment/AutoMovieArchetypeGarmentClosure";

const params: AutoMovieArchetypeFootwear.IParams = {
  length: 0.26, width: 0.09, height: 0.065, vamp: 0.1, tongue: 0.09, density: 0.2, allowance: 0.002,
  sole: AutoMovieArchetypeGarmentFabric.declare({ preset: "blackDenim" }), counter: AutoMovieArchetypeGarmentFabric.declare({ preset: "ponteRoma" }),
};

it("sews the flexible sole and upper around a laced throat with a free tongue", () => {
  const cut = cutGarment(AutoMovieArchetypeFootwear.draft(undefined, { ...params, fastenings: [
    AutoMovieArchetypeGarmentClosure.lacing({ id: "lace", pairs: [0.05, 0.08].map((x) => ({
      left: { panel: "left", point: { x, y: 0.06 } }, right: { panel: "right", point: { x: 0.26 - x, y: 0.06 } },
    })) }),
  ] }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const topology = cut.value.topology!;
  assert.equal(topology.rims.length, 1);
  assert.equal(topology.seams.length, 12);
  assert.equal(topology.closures!.length, 2);
  assert.ok(nclose(cut.value.outlines[0]!.grossArea, 0.0234, 1e-10));
  assert.ok(topology.sites!.some((s) => s.id === "tongueGrip" && s.type === "face"));
});

it("fits both quarters to a changed vamp and preserves the sole, counter and free tongue", () => {
  const options = { ...params, width: 0.1, length: 0.28, height: 0.07, vamp: 0.12, tongue: 0.08 };
  const cut = cutGarment(AutoMovieArchetypeFootwear.draft(undefined, options));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const { outlines, pattern, topology } = cut.value;
  assert.deepEqual(cut.value.closures, []);
  assert.ok(topology && topology.rims.length === 1);
  assert.ok(topology.rims[0]!.names.every((name) => name === "mouth"));
  for (const seam of topology.seams)
    for (const [i, a] of seam.a.entries())
      assert.equal(topology.particles[a], topology.particles[seam.b[i]!], seam.id);
  const areas = { sole: 0.028, left: 0.0196, right: 0.0196, toe: 0.007, counter: 0.007, vamp: 0.012, tongue: 0.008 };
  for (const [id, area] of Object.entries(areas)) {
    const panel = pattern.panels.find((p) => p.id === id)!;
    assert.ok(nclose(outlines.find((o) => o.panel === id)!.grossArea, area, 1e-10), id);
    assert.ok(panel.edges.every((e) => e.allowance === options.allowance));
    if (id === "sole" || id === "counter") assert.deepEqual(panel.fabric, options[id]);
    if (id === "left" || id === "right") {
      const throat = panel.edges.find((e) => e.id === "throat")!;
      assert.equal(throat.opening, "mouth");
      assert.ok(nclose(throat.points[0]!.x - throat.points.at(-1)!.x, 0.16, 1e-12));
    }
  }
});

it("rejects a vamp that leaves no throat", () => {
  const cut = cutGarment(AutoMovieArchetypeFootwear.draft(undefined, { ...params, vamp: 0.26 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("vamp")));
});
