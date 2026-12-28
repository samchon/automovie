import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { GROOMING_PROP_DRAW_MODELS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_MODELS";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSqueezeTube } from "./AutoMovieArchetypeSqueezeTube";

describe("AutoMovieArchetypeSqueezeTube", (): void => {
  test("caps the Alltub diameter's body with a 15 mm cap that twists off two turns", (): void => {
    for (const [model, width] of [
      ["alltub19", 0.019],
      ["alltub40", 0.04],
    ] satisfies ["alltub19" | "alltub40", number][]) {
      readObjects(
        {
          tube: AutoMovieArchetypeSqueezeTube.part({
            model,
            capLength: CARE_INPUTS.tube.capLength,
            capDiameter: CARE_INPUTS.tube.capDiameter,
            capTravel: CARE_INPUTS.tube.capTravel,
            kg: CARE_INPUTS.tube.mass,
          }),
        },
        ({ extent, site }) => {
          const bounds = extent("tube");
          assert.ok(Math.abs(bounds.max.x - bounds.min.x - width) <= 3e-4, `${model} diameter`);
          const totalLength = bounds.max.z - bounds.min.z;
          const shoulder = totalLength - CARE_INPUTS.tube.capLength;
          const capGrip = site("tube", "capGrip");
          assert.ok(
            Math.abs(capGrip.at[2] - (shoulder + CARE_INPUTS.tube.capLength / 2)) <= 1e-9,
            "cap grip midpoint",
          );
          // Turns two full turns (720 degrees) and stops past its travel.
          const turned = site("tube", "capGrip", { cap: 720 });
          assert.ok(Math.abs(turned.out[1] - capGrip.out[1]) <= 1e-9, "full two turns");
          assert.throws(() => site("tube", "capGrip", { cap: 721 }));
          // The dispensing face sits at the nozzle end inside the cap and stays fixed.
          const face = site("tube", "face");
          assert.ok(face.at[2] > shoulder && face.at[2] < totalLength, "dispenses at nozzle end");
          assert.deepEqual(site("tube", "face", { cap: 180 }), face, "nozzle stays still");
        },
      );
    }
  });

  test("squeezes the body in a power grip along its barrel", (): void => {
    readObjects(
      {
        tube: AutoMovieArchetypeSqueezeTube.part({
          model: "alltub25",
          capLength: CARE_INPUTS.tube.capLength,
          capDiameter: CARE_INPUTS.tube.capDiameter,
          capTravel: CARE_INPUTS.tube.capTravel,
          kg: CARE_INPUTS.tube.mass,
        }),
      },
      ({ compiler, extent }) => {
        const bounds = extent("tube");
        const barrelLength = bounds.max.z - bounds.min.z - CARE_INPUTS.tube.capLength;
        const grip = requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id: "tube" },
            { type: "affordances" },
          ),
        ).find((entry) => entry.id === "grip")!;
        assert.ok(grip.surface?.type === "line", "grip line");
        assert.ok(
          Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x - 0.7 * barrelLength) <=
            1e-9,
        );
        assert.ok(Math.abs(grip.frame.translation.z - barrelLength / 2) <= 1e-9);
        assert.ok(
          Math.abs(2 * (grip.surface.radius ?? 0) - GROOMING_PROP_DRAW_MODELS.tube.alltub25.width!) <=
            1e-9,
        );
      },
    );
  });

  test("builds an author's own tube and preserves dual detail", (): void => {
    const custom = AutoMovieArchetypeSqueezeTube.part({
      model: "specimen",
      length: 0.21,
      width: 0.045,
      capLength: CARE_INPUTS.tube.capLength,
      capDiameter: 0.03,
      capTravel: CARE_INPUTS.tube.capTravel,
      kg: CARE_INPUTS.tube.mass,
    });
    readObjects({ tube: custom }, ({ compiler, extent }) => {
      const bounds = extent("tube");
      assert.ok(Math.abs(bounds.max.z - bounds.min.z - 0.21) <= 1e-9, "length");
      assert.ok(Math.abs(bounds.max.x - bounds.min.x - 0.045) <= 3e-4, "width");
      const capGrip = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "tube" },
          { type: "affordances" },
        ),
      ).find((entry) => entry.id === "capGrip")!;
      assert.ok(capGrip.surface?.type === "line", "capGrip line");
      assert.ok(Math.abs(2 * (capGrip.surface.radius ?? 0) - 0.03) <= 1e-9, "cap diameter");
    });
    assertPartDualDetail({ tube: custom });
  });
});
