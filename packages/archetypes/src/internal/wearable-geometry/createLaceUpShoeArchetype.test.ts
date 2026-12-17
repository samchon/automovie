import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createLaceUpShoeArchetype } from "./createLaceUpShoeArchetype";

test("exposes both lace apertures on the material ring bores", () => {
  const shoe = requireArchetypeFixture(createLaceUpShoeArchetype({}));
  for (const [side, key] of [
    ["left", "laceLeft"], ["right", "laceRight"],
  ] as const) {
    const site = shoe.affordance(key);
    const centre = site.frame.translation;
    const ring = shoe.parts.filter(({ id }) => new RegExp(`^${side}-eyelet-1-[0-9]+$`).test(id));
    assert.equal(ring.length, 12);
    for (const part of ring) {
      const geometry = part.geometry;
      assert.ok(geometry.type === "primitive" && geometry.shape.type === "capsule");
      const pin = part.transform?.translation;
      assert.ok(pin !== undefined && site.radius !== undefined);
      const bore = Math.hypot(pin.x - centre.x, pin.z - centre.z) - geometry.shape.radius;
      assert.ok(Math.abs(bore - site.radius) <= 1e-12);
      assert.ok(Math.abs(centre.y - (pin.y + geometry.shape.radius)) <= 1e-12);
    }
  }
});
