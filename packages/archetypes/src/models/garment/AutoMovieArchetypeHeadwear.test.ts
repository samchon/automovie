import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeHeadwear as Head } from "./AutoMovieArchetypeHeadwear";
import { AutoMovieArchetypeGarmentFabric as F } from "./AutoMovieArchetypeGarmentFabric";

const params: Head.IParams = {
  girth: 0.56, band: 0.03, crown: 0.15, gores: 6, allowance: 0.002, density: 0.2,
  bandFabric: F.declare({ preset: "ribKnit" }),
};

it("joins every gore to the band with one entry and optional brim and ear flaps", () => {
  for (const style of [{}, { brim: 0.06, ears: 0.08 }]) {
    const cut = cutGarment(Head.draft(undefined, { ...params, ...style }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.equal(cut.value.topology!.rims.length, 1);
    if (!style.brim) assertGarmentGirth(cut.value, "mouth", params.girth);
    assert.equal(cut.value.topology!.seams.length, style.brim ? 21 : 18);
    const area = cut.value.outlines.filter((o) => o.panel.startsWith("gore")).reduce((sum, o) => sum + o.grossArea, 0);
    assert.ok(nclose(area, 0.042, 1e-10));
  }
});

it("changes crown sector count and adds only the requested band extensions", () => {
  for (const style of [{ brim: 0.05 }, { ears: 0.07 }]) {
    const cut = cutGarment(Head.draft(undefined, {
      ...params, ...style, gores: 4, girth: 0.6, band: 0.04, crown: 0.16,
    }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { pattern, outlines, topology } = cut.value;
    const extensions = style.brim ? ["brim"] : ["leftEar", "rightEar"];
    assert.equal(outlines.length, 8 + extensions.length);
    for (const { panel, grossArea } of outlines) {
      if (panel.startsWith("band")) {
        assert.ok(nclose(grossArea, 0.006, 1e-12));
        assert.deepEqual(pattern.panels.find((p) => p.id === panel)!.fabric, params.bandFabric);
      } else if (panel.startsWith("gore")) assert.ok(nclose(grossArea, 0.012, 1e-12));
      else {
        assert.ok(extensions.includes(panel));
        assert.ok(nclose(grossArea, style.brim ? 0.0075 : 0.0105, 1e-12));
      }
    }
    assert.ok(topology);
    assert.equal(topology.rims.length, 1);
    assertGarmentGirth(cut.value, "mouth", style.brim ? 0.7 : 0.88);
    for (const name of extensions) {
      const seam: (typeof topology.seams)[number] = topology.seams.find((s) => s.id === name)!;
      const band = name === "brim" ? "band0" : name === "leftEar" ? "band1" : "band3";
      assert.equal(topology.panels[seam.a[0]!], band);
      assert.equal(topology.panels[seam.b[0]!], name);
    }
  }
});

it("reports a band with no height", () => {
  const cut = cutGarment(Head.draft(undefined, { ...params, band: 0 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("band")));
});

it("rejects fractional crown sectors", () => {
  const cut = cutGarment(Head.draft(undefined, { ...params, gores: 4.5 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("gores")));
});
