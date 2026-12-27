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

it("reports a band with no height", () => {
  const cut = cutGarment(Head.draft(undefined, { ...params, band: 0 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("band")));
});

it("rejects fractional crown sectors", () => {
  const cut = cutGarment(Head.draft(undefined, { ...params, gores: 4.5 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("gores")));
});
