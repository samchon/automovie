import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieResult } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";

type Phone = Extract<ReturnType<typeof AutoMovieArchetypePhone.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

describe("AutoMovieArchetypePhone", (): void => {
  test("draws the measured case and weight across Apple's stated bands over 200 seeds, and their middles without a seed", (): void => {
    const { width, height, thickness, mass } = AutoMovieArchetypeDevice.BANDS.phone;
    assert.ok(width !== undefined && height !== undefined && thickness !== undefined && mass !== undefined);
    const rows = [
      { name: "width", minimum: width.minimum, maximum: width.maximum, source: width.source, measure: (phone: Phone): number => archetypeExtent(phone, "x").size },
      { name: "height", minimum: height.minimum, maximum: height.maximum, source: height.source, measure: (phone: Phone): number => archetypeExtent(phone, "y").size },
      { name: "thickness", minimum: thickness.minimum, maximum: thickness.maximum, source: thickness.source, measure: (phone: Phone): number => archetypeExtent(phone, "z").size },
      { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, measure: (phone: Phone): number => phone.body.mass },
    ];
    assert.deepEqual(archetypeBandSweep.measure(rows, (seed: number): Phone => requireArchetypeFixture(AutoMovieArchetypePhone.create({}, seed))), []);
    const middle: Phone = requireArchetypeFixture(AutoMovieArchetypePhone.create({}));
    for (const row of rows) assert.ok(Math.abs(row.measure(middle) - (row.minimum + row.maximum) / 2) <= 1e-12, `${row.name} at its band's middle`);
  });

  test("centres the glass on the front inside its edges and the lens high on the back, looking out", (): void => {
    for (const seed of [1, 2, 3]) {
      const phone: Phone = requireArchetypeFixture(AutoMovieArchetypePhone.create({}, seed));
      const x = archetypeExtent(phone, "x");
      const y = archetypeExtent(phone, "y");
      const z = archetypeExtent(phone, "z");
      const screen = phone.affordance("screen");
      assert.ok(Math.abs(screen.frame.translation.x - (x.low + x.high) / 2) <= 1e-12 && Math.abs(screen.frame.translation.y - (y.low + y.high) / 2) <= 1e-12, `${seed} centred`);
      assert.ok((screen.width ?? 0) < x.size && (screen.depth ?? 0) < y.size, `${seed} inside the front's edges`);
      const lens = phone.affordance("lens");
      assert.ok(Math.abs(lens.frame.translation.z - z.low) <= 1e-12 && lens.frame.translation.y > (y.low + y.high) / 2, `${seed} high on the back`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(lens.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} looking out of the back`);
    }
  });

  test("holds the case by a power grip on its back from the bottom up and a lateral pinch across its width near the bottom", (): void => {
    for (const seed of [4, 5]) {
      const phone: Phone = requireArchetypeFixture(AutoMovieArchetypePhone.create({}, seed));
      const x = archetypeExtent(phone, "x");
      const y = archetypeExtent(phone, "y");
      const z = archetypeExtent(phone, "z");
      const grip = phone.affordance("grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs((grip.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the thickness`);
      const length: number = grip.length ?? 0;
      assert.ok(length > 0 && length < y.size && grip.frame.translation.y - length / 2 >= y.low - 1e-12, `${seed} up the case from the bottom`);
      assert.ok(grip.frame.translation.y < (y.low + y.high) / 2, `${seed} on the lower half`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} on the back`);
      const pinch = phone.affordance("pinch");
      assert.equal(pinch.grip, "lateral");
      assert.ok(Math.abs((pinch.length ?? 0) - x.size) <= 1e-12 && Math.abs((pinch.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the width`);
      assert.ok(pinch.frame.translation.y > y.low && pinch.frame.translation.y < grip.frame.translation.y, `${seed} below the grip's middle`);
    }
  });
});
