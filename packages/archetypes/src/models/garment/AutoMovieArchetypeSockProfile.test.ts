import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeSock } from "./AutoMovieArchetypeSock";
import { AutoMovieArchetypeGarmentFabric } from "./AutoMovieArchetypeGarmentFabric";

const rib = AutoMovieArchetypeGarmentFabric.declare({ preset: "ribKnit" });
const params: AutoMovieArchetypeSock.IParams = {
  foot: 0.22, ankle: 0.2, cuff: 0.19, length: 0.25, ankleHeight: 0.14, height: 0.4,
  allowance: { seam: 0.002, cuff: 0.01 }, density: 0.2, segments: 8,
  profile: [{ height: 0.26, girth: 0.32 }], band: { height: 0.04, fabric: rib, plies: 2 },
};

it("keeps the leg profile and separate cuff for all three terminations", () => {
  for (const style of ["closed", "openToe", "footless"] as const) {
    const cut = cutGarment(AutoMovieArchetypeSock.draft(undefined, { ...params, style }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology, pattern } = cut.value;
    assert.equal(topology!.rims.length, style === "closed" ? 1 : 2);
    const shin = pattern.panels.find((p) => p.id === "right")!.edges.find((e) => e.id === "shin")!;
    assert.ok(nclose(shin.points[1]!.x, 0.16, 1e-10));
    assert.ok(nclose(shin.points.at(-1)!.y, 0.36, 1e-10));
    assert.ok(nclose(cut.value.outlines[2]!.grossArea, 0.0038, 1e-10));
  }
});

it("omits the foot and its sites below the ankle and refuses guards on missing cloth", () => {
  const ankle = AutoMovieArchetypeSock.draft(undefined, { ...params, style: "footless" });
  const changed = AutoMovieArchetypeSock.draft(undefined, {
    ...params, style: "footless", length: 0, foot: 0, toe: 0, heel: 0, pouch: 0.07,
  });
  assert.deepEqual(changed, ankle);
  const leg = cutGarment(changed);
  assert.ok(leg.success, leg.success ? "" : JSON.stringify(leg.errors));
  assert.deepEqual(leg.value.sites.map(({ id }) => id).sort(), ["leftCuff", "mouth", "rightCuff"]);
  const guard = { inset: 0.03, width: 0.02, height: 0.03, fabric: rib };
  for (const [style, key] of [["footless", "heelGuard"], ["footless", "toeGuard"], ["openToe", "toeGuard"]] as const) {
    const cut = cutGarment(AutoMovieArchetypeSock.draft(undefined, { ...params, style, [key]: guard }));
    assert.ok(!cut.success && cut.errors.some((e) => e.path.includes(key)));
  }
});

it("sews independent heel and toe guards and rejects reversed leg levels", () => {
  const guard = { inset: 0.03, width: 0.02, height: 0.03, fabric: rib };
  const cut = cutGarment(AutoMovieArchetypeSock.draft(undefined, { ...params, heelGuard: guard, toeGuard: guard }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.equal(cut.value.topology!.overlays!.length, 16);
  assert.equal(cut.value.outlines.length, 8);
  const bad = cutGarment(AutoMovieArchetypeSock.draft(undefined, { ...params, profile: [{ girth: 0.3, height: 0.38 }] }));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("profile")));
});
