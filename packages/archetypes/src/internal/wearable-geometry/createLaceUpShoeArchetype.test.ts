import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeLaceUpShoe } from "../../props/equipment/AutoMovieArchetypeLaceUpShoe";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";

test("the lace takes its anchors from the admitted footprint alone", () => {
  for (const seed of [undefined, 1, 42]) {
    for (const params of [{}, { length: 0.27, width: 0.126 }, { length: 0.31, width: 0.104 }]) {
      const eyelets = requireArchetypeFixture(AutoMovieArchetypeLaceUpShoe.eyelets({
        ...params, get id(): never { throw new Error("read the model identity"); },
      }, seed));
      const shoe = requireArchetypeFixture(AutoMovieArchetypeLaceUpShoe.create(params, seed));
      for (const id of ["laceLeft", "laceRight"] as const)
        assert.deepEqual(eyelets[id], shoe.affordance(id).frame.translation);
      eyelets.laceLeft.x = NaN;
      const fresh = requireArchetypeFixture(AutoMovieArchetypeLaceUpShoe.eyelets(params, seed));
      assert.deepEqual(fresh.laceLeft, shoe.affordance("laceLeft").frame.translation);
    }
  }
  const invalid = { length: NaN, width: 0.2 };
  const refused = AutoMovieArchetypeLaceUpShoe.eyelets(invalid);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map((error) => error.axis), ["length", "width"]);
  assert.deepEqual(refused, AutoMovieArchetypeLaceUpShoe.create(invalid));
});

test("exposes both lace apertures on the material ring bores", () => {
  const shoe = requireArchetypeFixture(AutoMovieArchetypeLaceUpShoe.create());
  assert.equal(archetypeExtent(shoe, "y", ["sole"]).low, 0);
  for (const [side, key, signedX] of [
    ["left", "laceLeft", 0.025], ["right", "laceRight", -0.025],
  ] as const) {
    const site = shoe.affordance(key);
    const centre = site.frame.translation;
    assert.equal(site.kind, "circular-aperture");
    assert.ok(Math.abs(centre.x - signedX) <= 1e-12);
    assert.ok(Math.abs(centre.z + 0.024) <= 1e-12);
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
