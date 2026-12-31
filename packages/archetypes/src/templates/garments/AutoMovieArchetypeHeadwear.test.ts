import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { assertGarmentGirth } from "../../internal/test/archetypes/assertGarmentGirth";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeHeadwear } from "./AutoMovieArchetypeHeadwear";
import { AutoMovieArchetypeGarmentFabric } from "../../primitives/garment/AutoMovieArchetypeGarmentFabric";

const params: AutoMovieArchetypeHeadwear.IParams = {
  girth: 0.56, band: 0.03, crown: 0.15, gores: 6, allowance: 0.002, density: 0.2,
  bandFabric: AutoMovieArchetypeGarmentFabric.declare({ preset: "ribKnit" }),
};

it("joins every gore to the band with one entry and optional brim and ear flaps", () => {
  for (const style of [{}, { brim: 0.06, ears: 0.08 }]) {
    const cut = cutGarment(AutoMovieArchetypeHeadwear.draft(undefined, { ...params, ...style }));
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
    const cut = cutGarment(AutoMovieArchetypeHeadwear.draft(undefined, {
      ...params, ...style, gores: 4, girth: 0.6, band: 0.04, crown: 0.16,
    }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { pattern, outlines, topology } = cut.value;
    assert.ok(topology);
    for (const [current, next] of [[0, 1], [1, 2], [2, 3], [3, 0]])
      for (const family of ["gore", "band"]) {
        const seam: (typeof topology.seams)[number] =
          topology.seams.find((s) => s.id === `${family}${current}`)!;
        assert.equal(topology.panels[seam.a[0]!], `${family}${current}`);
        assert.equal(topology.panels[seam.b[0]!], `${family}${next}`);
      }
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
    assert.equal(topology.rims.length, 1);
    assert.deepEqual(cut.value.holds.map(({ opening }) => opening), ["mouth"]);
    assert.deepEqual(cut.value.sites.map(({ id }) => id), ["mouth"]);
    assert.ok(nclose(cut.value.sites[0]!.depth!, 0.2, 1e-12));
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
  const cut = cutGarment(AutoMovieArchetypeHeadwear.draft(undefined, { ...params, band: 0 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("band")));
});

it("rejects fractional crown sectors", () => {
  for (const gores of [4.5, 3, 0x1_0000_0000]) {
    const draft = AutoMovieArchetypeHeadwear.draft(undefined, { ...params, gores, ...(gores === 4.5 ? {} : { brim: 0.06, ears: 0.08 }) });
    assert.deepEqual(draft.pieces, []);
    assert.deepEqual(draft.seams, []);
    const expanded = AutoMovieCompiler.expandGarmentGroups(draft);
    assert.ok(!expanded.success && expanded.errors.some((e) => e.value === gores));
    assert.deepEqual(expanded.value.pieces, []);
    assert.deepEqual(expanded.value.seams, []);
    assert.deepEqual(expanded.value.figures!.map(({ id }) => id), ["depth"]);
    const cut = cutGarment(draft);
    assert.ok(!cut.success && cut.errors.some((e) => e.path === "$.gores" && e.value === gores));
  }
});
