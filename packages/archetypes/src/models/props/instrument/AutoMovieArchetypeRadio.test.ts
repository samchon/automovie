import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";

/**
 * Motorola's CP200d spec sheet: 61.5 by 127.7 mm, its depth and weight by
 * battery, 42 mm and 406 g on the 1400 mAh NiMH, 39 mm and 341 g on the 1600
 * mAh, 44 mm and 346 g on the 2250 mAh and 44 mm and 348 g on the 2900 mAh
 * lithium-ion battery.
 */
const MODELS = [
  ["nimh1400", 0.042, 0.406],
  ["liIon1600", 0.039, 0.341],
  ["liIon2250", 0.044, 0.346],
  ["liIon2900", 0.044, 0.348],
] satisfies [AutoMovieArchetypeRadio.Model, number, number][];

describe("AutoMovieArchetypeRadio", (): void => {
  test("builds the CP200d on each battery at Motorola's size and weight, whatever the seed", (): void => {
    for (const [model, depth, mass] of MODELS)
      for (const seed of [undefined, 5]) {
        const radio = prepareStationery(AutoMovieArchetypeRadio.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeRadio.test.ts", line: 26, column: 41 },  model }, seed));
        assert.ok(Math.abs(archetypeExtent(radio.reader, "x").size - 0.0615) <= 1e-12, `${model} ${seed} width`);
        // The sheet's height is the case's, without the antenna and the knobs.
        assert.ok(Math.abs(archetypeExtent(radio.reader, "y", ["body", "facePlate"]).size - 0.1277) <= 1e-12, `${model} ${seed} height`);
        assert.ok(archetypeExtent(radio.reader, "y", ["antenna"]).low >= 0.1277 - 1e-12, `${model} ${seed} the antenna over the case`);
        assert.ok(Math.abs(archetypeExtent(radio.reader, "z").size - depth) <= 1e-12, `${model} ${seed} depth`);
        assert.ok(Math.abs(radio.model.properties!.mass - mass) <= 1e-12, `${model} ${seed} mass`);
      }
  });

  test("lays the speaker over the whole front and the power grip across the whole back", (): void => {
    for (const [model] of MODELS) {
      const radio = prepareStationery(AutoMovieArchetypeRadio.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeRadio.test.ts", line: 36, column: 39 },  model }, 5));
      const x = archetypeExtent(radio.reader, "x");
      const y = archetypeExtent(radio.reader, "y", ["body", "facePlate"]);
      const z = archetypeExtent(radio.reader, "z");
      const speaker = stationerySite(radio.model, "speaker");
      assert.ok(Math.abs(speaker.frame.translation.y - (y.low + y.high) / 2) <= 1e-12 && Math.abs(speaker.frame.translation.z - z.high) <= 1e-12, `${model} centred on the front`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(speaker.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${model} sounding out of the front`);
      assert.ok(Math.abs((speaker.width ?? 0) - x.size) <= 1e-12 && Math.abs((speaker.depth ?? 0) - y.size) <= 1e-12, `${model} the whole front`);
      const grip = stationerySite(radio.model, "grip");
      assert.equal(grip.grip, "power");
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${model} from the back`);
      assert.ok(Math.abs((grip.aperture ?? 0) - z.size) <= 1e-12 && Math.abs((grip.length ?? 0) - y.size) <= 1e-12, `${model} across the thickness, the whole height`);
    }
  });
});
