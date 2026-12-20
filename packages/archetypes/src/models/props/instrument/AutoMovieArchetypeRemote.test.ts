import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieResult } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../../internal/test/archetypes/assertArchetypeRefused";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";

type Remote = Extract<ReturnType<typeof AutoMovieArchetypeRemote.create>, IAutoMovieResult.ISuccess<unknown>>["value"];

describe("AutoMovieArchetypeRemote", (): void => {
  test("draws the measured case and weight across the stated remote bands over 200 seeds", (): void => {
    const { width, height, thickness, mass } = AutoMovieArchetypeDevice.BANDS.remote;
    assert.ok(width !== undefined && height !== undefined && thickness !== undefined && mass !== undefined);
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "width", minimum: width.minimum, maximum: width.maximum, source: width.source, measure: (remote: Remote): number => archetypeExtent(remote, "x").size },
          { name: "height", minimum: height.minimum, maximum: height.maximum, source: height.source, measure: (remote: Remote): number => archetypeExtent(remote, "y").size },
          { name: "thickness", minimum: thickness.minimum, maximum: thickness.maximum, source: thickness.source, measure: (remote: Remote): number => archetypeExtent(remote, "z").size },
          { name: "mass", minimum: mass.minimum, maximum: mass.maximum, source: mass.source, measure: (remote: Remote): number => remote.body.mass },
        ],
        (seed: number): Remote => requireArchetypeFixture(AutoMovieArchetypeRemote.create({}, seed)),
      ),
      [],
    );
  });

  test("keeps an author's width inside the band and refuses one beyond it, naming it", (): void => {
    const { width } = AutoMovieArchetypeDevice.BANDS.remote;
    assert.ok(width !== undefined);
    const inside: number = (width.minimum + width.maximum) / 2;
    assert.ok(Math.abs(archetypeExtent(requireArchetypeFixture(AutoMovieArchetypeRemote.create({ width: inside }, 7)), "x").size - inside) <= 1e-12);
    assertArchetypeRefused(AutoMovieArchetypeRemote.create({ width: width.maximum + 0.008 }, 7), { axis: "width" });
  });

  test("presses the button out of the front and holds the case by its back and a pinch across its width", (): void => {
    for (const seed of [0, 1, 2]) {
      const remote: Remote = requireArchetypeFixture(AutoMovieArchetypeRemote.create({}, seed));
      const x = archetypeExtent(remote, "x");
      const z = archetypeExtent(remote, "z");
      const button = remote.affordance("button");
      assert.ok(Math.abs(button.frame.translation.z - z.high) <= 1e-12, `${seed} on the front face`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(button.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} pressed into the front`);
      const grip = remote.affordance("grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs((grip.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the thickness`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} on the back`);
      assert.ok(grip.frame.translation.y < button.frame.translation.y, `${seed} below the button`);
      const pinch = remote.affordance("pinch");
      assert.ok(Math.abs((pinch.length ?? 0) - x.size) <= 1e-12 && Math.abs((pinch.aperture ?? 0) - z.size) <= 1e-12, `${seed} across the width`);
    }
  });
});
