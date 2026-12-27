import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** Apple's 10th-generation iPad (support.apple.com 111840): 179.5 by 248.6 by 7 mm, 477 g with Wi-Fi and 481 g cellular. */
const MODELS = [
  ["wifi", 0.477],
  ["cellular", 0.481],
] satisfies [AutoMovieArchetypeTablet.Model, number][];
const SIZE = { x: 0.1795, y: 0.2486, z: 0.007 } as const;

describe("AutoMovieArchetypeTablet", (): void => {
  test("builds each iPad whole at Apple's size and weight, standing on its bottom edge", (): void => {
    for (const [model, mass] of MODELS) {
      const tablet = prepareStationery(AutoMovieArchetypeTablet.create({ model }));
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(archetypeExtent(tablet.reader, axis).size - SIZE[axis]) <= 1e-12, `${model} ${axis}`);
      assert.ok(Math.abs(archetypeExtent(tablet.reader, "y").low) <= 1e-12, `${model} on Y zero`);
      assert.ok(Math.abs(tablet.model.properties!.mass - mass) <= 1e-12, `${model} mass`);
    }
  });

  test("centres the display on the front inside its bezel and the power grip across the whole back", (): void => {
    const build = { display: { ...AutoMovieArchetypeTablet.BUILD.display, width: 0.8, height: 0.9 } };
    const { model } = prepareStationery(AutoMovieArchetypeTablet.create({ model: "wifi", build }));
    const screen = stationerySite(model, "face");
    assert.ok(Math.abs(screen.frame.translation.y - SIZE.y / 2) <= 1e-12 && Math.abs(screen.frame.translation.z - SIZE.z / 2) <= 1e-12, "centred on the front");
    assert.ok(Math.abs(screen.width! - 0.8 * SIZE.x) <= 1e-12 && Math.abs(screen.depth! - 0.9 * SIZE.y) <= 1e-12, "the whole display");
    const grip = stationerySite(model, "grip");
    assert.ok(Math.abs(grip.frame.translation.y - SIZE.y / 2) <= 1e-12, "at the case's middle");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, "from the back");
    assert.ok(Math.abs(grip.aperture! - SIZE.z) <= 1e-12 && Math.abs(grip.length! - SIZE.y) <= 1e-12, "across the thickness, the whole height");
  });
});
