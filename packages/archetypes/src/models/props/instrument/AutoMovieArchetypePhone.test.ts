import { PHONE_MODELS } from "../../../internal/handheld-electronics/PHONE_MODELS";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";


describe("AutoMovieArchetypePhone", (): void => {
  test("keeps each iPhone 16 size and mass paired over 200 seeds", () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 200; ++seed) {
      const { reader, model } = prepareStationery(AutoMovieArchetypePhone.create({ }, seed));
      const mass = model.dimensions.mass!;
      // The parts' shares of the whole are added up again.
      assert.ok(Math.abs(model.properties!.mass - mass) <= 1e-12);
      seen.add(mass);
      const [width, height] = mass === PHONE_MODELS.iphone16.mass
        ? [PHONE_MODELS.iphone16.width, PHONE_MODELS.iphone16.height]
        : [PHONE_MODELS.iphone16Plus.width, PHONE_MODELS.iphone16Plus.height];
      assert.ok(Math.abs(archetypeExtent(reader, "x").size - width) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "y").size - height) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "z").size - PHONE_MODELS.iphone16.thickness) <= 1e-12);
    }
    assert.deepEqual(seen, new Set([PHONE_MODELS.iphone16.mass, PHONE_MODELS.iphone16Plus.mass]));
    const fixed = prepareStationery(AutoMovieArchetypePhone.create({ model: "iphone16Plus" }));
    assert.equal(fixed.model.dimensions.mass, PHONE_MODELS.iphone16Plus.mass);
  });
  test("centres the glass on the front inside its edges and the lens high on the back, looking out", (): void => {
    for (const seed of [1, 2, 3]) {
      const phone = prepareStationery(AutoMovieArchetypePhone.create({ }, seed));
      const x = archetypeExtent(phone.reader, "x");
      const y = archetypeExtent(phone.reader, "y");
      const z = archetypeExtent(phone.reader, "z");
      const screen = stationerySite(phone.model, "face");
      assert.ok(Math.abs(screen.frame.translation.x - (x.low + x.high) / 2) <= 1e-12 && Math.abs(screen.frame.translation.y - (y.low + y.high) / 2) <= 1e-12, `${seed} centred`);
      assert.ok((screen.width ?? 0) < x.size && (screen.depth ?? 0) < y.size, `${seed} inside the front's edges`);
      const lens = stationerySite(phone.model, "lens");
      assert.ok(Math.abs(lens.frame.translation.z - z.low) <= 1e-12 && lens.frame.translation.y > (y.low + y.high) / 2, `${seed} high on the back`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(lens.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} looking out of the back`);
    }
  });

  test("holds the case by a power grip on its back from the bottom up and a lateral pinch across its width near the bottom", (): void => {
    for (const seed of [4, 5]) {
      const phone = prepareStationery(AutoMovieArchetypePhone.create({ }, seed));
      const x = archetypeExtent(phone.reader, "x");
      const y = archetypeExtent(phone.reader, "y");
      const z = archetypeExtent(phone.reader, "z");
      const grip = stationerySite(phone.model, "grip");
      assert.ok(Math.abs((grip.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the thickness`);
      const length: number = grip.length ?? 0;
      assert.ok(length > 0 && length < y.size && grip.frame.translation.y - length / 2 >= y.low - 1e-12, `${seed} up the case from the bottom`);
      assert.ok(grip.frame.translation.y < (y.low + y.high) / 2, `${seed} on the lower half`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} on the back`);
      const pinch = stationerySite(phone.model, "pinch");
      assert.ok(Math.abs((pinch.length ?? 0) - x.size) <= 1e-12 && Math.abs((pinch.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the width`);
      assert.ok(pinch.frame.translation.y > y.low && pinch.frame.translation.y < grip.frame.translation.y, `${seed} below the grip's middle`);
    }
  });
});
