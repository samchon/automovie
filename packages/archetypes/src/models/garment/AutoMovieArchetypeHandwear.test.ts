import assert from "node:assert/strict";
import { it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeHandwear as Hand } from "./AutoMovieArchetypeHandwear";

const finger = { width: 0.021, length: 0.07, gusset: 0.01 };
const params: Hand.IParams = {
  side: "right", kind: "full", palm: 0.1, thumbBase: 0.035,
  thumb: { width: 0.03, length: 0.055, gusset: 0.013 },
  fingers: [finger, { ...finger, length: 0.08 }, finger, { ...finger, length: 0.055 }],
  allowance: 0.001, density: 0.2,
};

it("joins the palm, back and gussets around each closed or open digit", () => {
  for (const side of ["left", "right"] as const)
    for (const kind of ["full", "fingerless", "mitten"] as const) {
      const fingers = kind === "mitten" ? [{ ...finger, width: 0.09 }] : params.fingers;
      const cut = cutGarment(Hand.draft(undefined, { ...params, kind, side, fingers }));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const topology = cut.value.topology!;
      assert.equal(topology.rims.length, kind === "fingerless" ? 6 : 1);
      assert.ok(topology.rims.some((rim) => rim.names.every((name) => name === "wrist")));
      assert.equal(cut.value.outlines.length, kind === "mitten" ? 10 : 22);
      assert.ok(topology.seams.every((s) => s.a.length === s.b.length));
    }
});

it("rejects a thumb root above the palm", () => {
  const cut = cutGarment(Hand.draft(undefined, { ...params, thumbBase: 0.08 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("thumbBase")));
});
