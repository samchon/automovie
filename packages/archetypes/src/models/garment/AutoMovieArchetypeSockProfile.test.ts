import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeSock as Sock } from "./AutoMovieArchetypeSock";
import { AutoMovieArchetypeGarmentFabric as F } from "./AutoMovieArchetypeGarmentFabric";

const rib = F.declare({ preset: "ribKnit" });
const params: Sock.IParams = {
  foot: 0.22, ankle: 0.2, cuff: 0.19, length: 0.25, ankleHeight: 0.14, height: 0.4,
  allowance: { seam: 0.002, cuff: 0.01 }, density: 0.2, segments: 8,
  profile: [{ height: 0.26, girth: 0.32 }], band: { height: 0.04, fabric: rib, plies: 2 },
};

it("keeps the leg profile and separate cuff for all three terminations", () => {
  for (const style of ["closed", "openToe", "footless"] as const) {
    const cut = cutGarment(Sock.draft(undefined, { ...params, style }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const { topology, pattern } = cut.value;
    assert.equal(topology!.rims.length, style === "closed" ? 1 : 2);
    const shin = pattern.panels.find((p) => p.id === "right")!.edges.find((e) => e.id === "shin")!;
    assert.ok(nclose(shin.points[1]!.x, 0.16, 1e-10));
    assert.ok(nclose(shin.points.at(-1)!.y, 0.36, 1e-10));
    assert.ok(nclose(cut.value.outlines[2]!.grossArea, 0.0038, 1e-10));
  }
});

it("sews independent heel and toe guards and rejects reversed leg levels", () => {
  const guard = { inset: 0.03, width: 0.02, height: 0.03, fabric: rib };
  const cut = cutGarment(Sock.draft(undefined, { ...params, heelGuard: guard, toeGuard: guard }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.equal(cut.value.topology!.overlays!.length, 16);
  assert.equal(cut.value.outlines.length, 8);
  const bad = cutGarment(Sock.draft(undefined, { ...params, profile: [{ girth: 0.3, height: 0.38 }] }));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("profile")));
});
