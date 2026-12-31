import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const OWN = OWN_LONG_TOOL_INPUTS.broom;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeBroom", (): void => {
  test("takes the two hands round the shaft at their stated heights and yields under its bristles alone", (): void => {
    // Authored loads and depths: no broom was measured.
    const squeeze = {
      type: "squeeze",
      area: 0.01,
      readings: [{ load: 30, depth: 0.004 }, { load: 90, depth: 0.012 }],
      greatest: 0.03,
      source: "Authored for this test.",
    } as const;
    const { publication, model } = prepareStationery(AutoMovieArchetypeBroom.create({ ...OWN, squeeze }));
    for (const [id, height] of [["lowerGrip", OWN.lowerGripHeight], ["upperGrip", OWN.upperGripHeight]] as const) {
      const grip = stationerySite(model, id);
      assert.equal(grip.symmetry, "round", id);
      assert.ok(Math.abs(grip.aperture! - OWN.shaftDiameter) <= 1e-12, `${id} round the shaft`);
      near(grip.frame.translation, { x: 0, y: height, z: 0 }, `${id} on the axis`);
      near(
        AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }),
        { x: 0, y: 0, z: -1 },
        `${id} toward -Z`,
      );
    }
    near(
      AutoMovieGeometryQuaternion.rotateVector(stationerySite(model, "face").frame.rotation, { x: 0, y: 1, z: 0 }),
      { x: 0, y: -1, z: 0 },
      "sweeps with its underside",
    );
    assert.ok(model.masses.bristles! < model.masses.head!, "the bristles are lighter than the wood");
    assert.deepEqual(
      Object.keys(requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" }))).sort(),
      publishedParts({ compiler: archetypeFamilyCompiler, publication }, "bristles"),
    );
  });

  test("reports an upper hand above the shaft or level with the lower", (): void => {
    for (const upperGripHeight of [OWN.length, OWN.lowerGripHeight]) {
      const faults = requireDrawnFaults(
        archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBroom.create({ ...OWN, upperGripHeight })),
      );
      assert.ok(faults.some(({ segments }) => segments.includes("upperGripHeight")), `${upperGripHeight}`);
    }
  });
});
