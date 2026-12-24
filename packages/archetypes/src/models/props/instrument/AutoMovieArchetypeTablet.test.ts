import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** Apple's 10th-generation iPad (support.apple.com 111840): 179.5 by 248.6 by 7 mm, 477 g with Wi-Fi and 481 g cellular. */
const MODELS = [
  ["wifi", 0.477],
  ["cellular", 0.481],
] satisfies [AutoMovieArchetypeTablet.Model, number][];
const SIZE = { x: 0.1795, y: 0.2486, z: 0.007 } as const;

describe("AutoMovieArchetypeTablet", (): void => {
  test("builds each iPad whole at Apple's size and weight, standing on its bottom edge, whatever the seed", (): void => {
    for (const [model, mass] of MODELS)
      for (const seed of [undefined, 2]) {
        const tablet = prepareStationery(AutoMovieArchetypeTablet.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeTablet.test.ts", line: 20, column: 42 },  model }, seed));
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(Math.abs(archetypeExtent(tablet.reader, axis).size - SIZE[axis]) <= 1e-12, `${model} ${seed} ${axis}`);
        assert.ok(Math.abs(archetypeExtent(tablet.reader, "y").low) <= 1e-12, `${model} ${seed} on Y zero`);
        assert.ok(Math.abs(tablet.model.properties!.mass - mass) <= 1e-12, `${model} ${seed} mass`);
      }
  });

  test("centres the display on the front inside its bezel and the power grip across the whole back", (): void => {
    const { display } = AutoMovieArchetypeTablet.BUILD;
    for (const [model] of MODELS) {
      const tablet = prepareStationery(AutoMovieArchetypeTablet.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeTablet.test.ts", line: 30, column: 40 },  model }, 1));
      const x = archetypeExtent(tablet.reader, "x");
      const y = archetypeExtent(tablet.reader, "y");
      const z = archetypeExtent(tablet.reader, "z");
      const screen = stationerySite(tablet.model, "screen");
      assert.ok(Math.abs(screen.frame.translation.y - (y.low + y.high) / 2) <= 1e-12 && Math.abs(screen.frame.translation.z - z.high) <= 1e-12, `${model} centred on the front`);
      assert.ok(Math.abs((screen.width ?? 0) - display.width * x.size) <= 1e-12 && Math.abs((screen.depth ?? 0) - display.height * y.size) <= 1e-12, `${model} the whole display`);
      const grip = stationerySite(tablet.model, "grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs(grip.frame.translation.y - (y.low + y.high) / 2) <= 1e-12, `${model} at the case's middle`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${model} from the back`);
      assert.ok(Math.abs((grip.aperture ?? 0) - z.size) <= 1e-12 && Math.abs((grip.length ?? 0) - y.size) <= 1e-12, `${model} across the thickness, the whole height`);
    }
  });
});
