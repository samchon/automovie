import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { partMass } from "../../../internal/test/archetypes/partMass";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeHandSaw", (): void => {
  test("reports the original tooth count before expanding the cutting edge", (): void => {
    const { kind: _kind, ...saw } = TOOL_INPUTS.saw;
    for (const teeth of [0, 2.5, 0x1_0000_0000]) {
      const result = archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeHandSaw.create({ ...saw, teeth, toothDepth: 0.006 }),
      );
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ segments, value }) =>
        segments.at(-1) === "teeth" && value === teeth), JSON.stringify(result.errors));
    }
  });

  test("cuts the author's teeth into the blade's +Z edge and holds the grip square to the hang", (): void => {
    const { kind: _kind, ...sawInputs } = TOOL_INPUTS.saw;
    const own = { teeth: 40, toothDepth: 0.006, length: 0.5, blade: 0.4 };
    const declaration = AutoMovieArchetypeHandSaw.create({ ...sawInputs, ...own });
    const { publication, model } = prepareStationery(declaration);
    const crossed = crossedFaces(declaration);
    /** Across the plate a sixth of a tooth under the tips, by teeth from the heel. */
    const across = (tooth: number): number => {
      const at = {
        y: own.length - own.blade + (tooth * own.blade) / own.teeth,
        z: 0.5 * sawInputs.bladeWidth - own.toothDepth / 6,
      };
      return crossed(["teeth"], { ...at, x: -0.01 }, { ...at, x: 0.01 });
    };
    for (let tooth = 0; tooth < own.teeth; ++tooth) {
      assert.ok(across(tooth + 0.48) >= 2, `tip ${tooth}`);
      assert.equal(across(tooth + 0.98), 0, `gullet ${tooth}`);
    }
    assert.ok(partMass(publication, "blade") > partMass(publication, "handle"));
    const grip = stationerySite(model, "grip");
    const face = stationerySite(model, "face");
    near(grip.frame.translation, { x: 0, y: (own.length - own.blade) / 2, z: 0 }, "grip");
    near(
      face.frame.translation,
      { x: 0, y: own.length - own.blade / 2, z: 0.5 * sawInputs.bladeWidth },
      "the tooth line's middle",
    );
    const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      grip.frame.rotation,
      { x: 1, y: 0, z: 0 },
    );
    const hang: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      face.frame.translation,
      grip.frame.translation,
    );
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(along, hang)) <= 1e-12, "square to the hang");
    near(
      AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }),
      { x: 1, y: 0, z: 0 },
      "taken from the side",
    );
  });
});
