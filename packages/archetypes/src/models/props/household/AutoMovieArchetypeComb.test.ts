import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";

describe("AutoMovieArchetypeComb", (): void => {
  test("hangs the teeth under the spine and holds the spine sideways along its whole length", (): void => {
    for (const seed of [0, 1, 2]) {
      const comb = prepareStationery(AutoMovieArchetypeComb.create({ location: { file: "src/models/props/household/AutoMovieArchetypeComb.test.ts", line: 13, column: 38 }, ...CARE_INPUTS.comb }, seed));
      const spine = archetypeExtent(comb.reader, "y", ["spine"]);
      const teeth = archetypeExtent(comb.reader, "y", ["teeth"]);
      assert.ok(Math.abs(teeth.high - spine.low) <= 1e-12, "the teeth meet the spine");
      assert.ok(Math.abs(teeth.low) <= 1e-12, "the tooth tips rest on Y zero");
      const grip = stationerySite(comb.model, "grip");
      const z = archetypeExtent(comb.reader, "z");
      assert.ok(Math.abs(grip.frame.translation.y - (spine.low + spine.high) / 2) <= 1e-12);
      assert.ok(Math.abs((grip.length ?? 0) - z.size) <= 1e-12);
      assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(comb.reader, "x", ["spine"]).size) <= 1e-12);
    }
  });

  test("combs with the tooth tips: the face points down at Y zero, half way along", (): void => {
    const comb = prepareStationery(AutoMovieArchetypeComb.create({ location: { file: "src/models/props/household/AutoMovieArchetypeComb.test.ts", line: 27, column: 36 }, ...CARE_INPUTS.comb, length: 0.13 }, 4));
    const face = stationerySite(comb.model, "face");
    assert.ok(Math.abs(face.frame.translation.z - 0.065) <= 1e-12 && face.frame.translation.y === 0);
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).y + 1) <= 1e-12);
    assert.equal(face.length, 0.13);
  });
});
