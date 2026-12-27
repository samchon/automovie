import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";

const OWN = OWN_LONG_TOOL_INPUTS.mop;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeMop", (): void => {
  test("turns the pad under a still shaft about its depth and its width, the hands round the shaft at their stated heights", (): void => {
    const { model, reader } = prepareStationery(AutoMovieArchetypeMop.create(OWN), true);
    for (const [id, height] of [["lowerGrip", OWN.lowerGripHeight], ["upperGrip", OWN.upperGripHeight]] as const) {
      const grip = stationerySite(model, id);
      assert.ok(Math.abs(grip.aperture! - OWN.shaftDiameter) <= 1e-12, `${id} round the shaft`);
      near(grip.frame.translation, { x: 0, y: height, z: 0 }, `${id} on the axis`);
      near(
        AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }),
        { x: 0, y: 0, z: -1 },
        `${id} toward -Z`,
      );
    }
    for (const [joint, across] of [["tilt", OWN.headDepth], ["roll", OWN.width]] as const) {
      const state = { [joint]: [30] };
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "y", ["head"], state).size -
            (0.5 * across + Math.sqrt(0.75) * OWN.headHeight),
        ) <= 1e-9,
        `the pad stands on its edge under ${joint}`,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "y", ["shaft"], state).high - OWN.length) <= 1e-9,
        `the shaft stands still under ${joint}`,
      );
      const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
      const down = AutoMovieGeometryQuaternion.rotateVector(
        stationerySite(pose, "face").frame.rotation,
        { x: 0, y: 1, z: 0 },
      );
      assert.ok(Math.abs(down.y + Math.sqrt(0.75)) <= 1e-9, `the face rides ${joint}`);
    }
  });
});
