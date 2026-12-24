import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TORCH_INPUTS } from "../../../executable/cases/internal/TORCH_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeTorch } from "./AutoMovieArchetypeTorch";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

describe("AutoMovieArchetypeTorch", (): void => {
  test("places barrel, wider head, power grip, lens and inward switch for both Maglite models", (): void => {
    for (const [modelName, figures] of Object.entries(
      AutoMovieArchetypeTorch.MODELS,
    ) as [AutoMovieArchetypeTorch.Model, AutoMovieArchetypeTorch.Figures][]) {
      const torch = prepareStationery(
        AutoMovieArchetypeTorch.create({
          location: {
            file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
            line: 20,
            column: 9,
          },
          ...TORCH_INPUTS,
          model: modelName,
        }),
      );
      const length: number = figures.length!;
      const diameter: number = figures.diameter!;
      const mass: number = figures.mass!;
      const barrelLen: number = length - TORCH_INPUTS.headLength;
      const barrel = archetypeExtent(torch.reader, "y", ["barrel"]);
      const head = archetypeExtent(torch.reader, "y", ["head"]);
      const headWidth = archetypeExtent(torch.reader, "x", ["head"]);
      assert.ok(Math.abs(barrel.low) <= 1e-12, `${modelName} tail at Y zero`);
      assert.ok(Math.abs(barrel.high - barrelLen) <= 1e-12, `${modelName} barrel length`);
      assert.ok(Math.abs(head.low - barrel.high) <= 1e-12, `${modelName} head joins barrel`);
      assert.ok(Math.abs(head.high - length) <= 1e-12, `${modelName} lens reaches length`);
      assert.ok(
        Math.abs(headWidth.size - figures.headDiameter!) <= 1e-12,
        `${modelName} head diameter`,
      );
      assert.ok(torch.model.properties !== null);
      assert.ok(Math.abs(torch.model.properties.mass - mass) <= 1e-9, `${modelName} mass`);

      const grip = stationerySite(torch.model, "grip");
      assert.ok(Math.abs(grip.frame.translation.y - barrelLen / 2) <= 1e-12);
      assert.ok(Math.abs((grip.length ?? 0) - barrelLen) <= 1e-12);
      assert.ok(Math.abs((grip.aperture ?? 0) - diameter) <= 1e-12);

      const lens = stationerySite(torch.model, "lens");
      assert.ok(Math.abs(lens.frame.translation.y - length) <= 1e-12);
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(lens.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).y - 1,
        ) <= 1e-12,
        `${modelName} lens points upward`,
      );

      const button = stationerySite(torch.model, "switch");
      assert.ok(
        Math.abs(
          button.frame.translation.y - (barrelLen - TORCH_INPUTS.switchOffset),
        ) <= 1e-12,
        `${modelName} switch height`,
      );
      assert.ok(
        Math.abs(
          button.frame.translation.z -
            (diameter / 2 + TORCH_INPUTS.switchTravel),
        ) <= 1e-12,
        `${modelName} switch raised from the +Z barrel surface`,
      );
      const cap = archetypeExtent(torch.reader, "z", ["button"]);
      assert.ok(
        Math.abs(cap.high - button.frame.translation.z) <= 1e-9,
        `${modelName} switch is drawn where it is pressed`,
      );
      assert.ok(
        Math.abs((button.travel ?? 0) - TORCH_INPUTS.switchTravel) <= 1e-12,
        `${modelName} switch travel`,
      );
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(button.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).z - 1,
        ) <= 1e-12,
        `${modelName} switch faces +Z`,
      );
    }
  });

  test("follows authored headLength, switchOffset and switchTravel inputs", (): void => {
    const custom = {
      headLength: 0.055,
      switchOffset: 0.03,
      switchTravel: 0.004,
    };
    const torch = prepareStationery(
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
          line: 102,
          column: 7,
        },
        ...custom,
        model: "twoCellD",
      }),
    );
    const barrelLen: number = 0.254 - custom.headLength;
    const barrel = archetypeExtent(torch.reader, "y", ["barrel"]);
    const button = stationerySite(torch.model, "switch");
    assert.ok(Math.abs(barrel.high - barrelLen) <= 1e-12);
    assert.ok(
      Math.abs(button.frame.translation.y - (barrelLen - custom.switchOffset)) <=
        1e-12,
    );
    assert.ok(Math.abs((button.travel ?? 0) - custom.switchTravel) <= 1e-12);
  });

  test("builds a small flashlight of its author's sizes and reports one that lacks a size, names a model or has a head narrower than its barrel", (): void => {
    const pocket: AutoMovieArchetypeTorch.IParams = {
      location: {
        file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
        line: 132,
        column: 13,
      },
      source: "specimen",
      length: 0.12,
      diameter: 0.022,
      headDiameter: 0.03,
      headLength: 0.03,
      mass: 0.09,
      switchOffset: 0.02,
      switchTravel: 0.002,
      switchDiameter: 0.008,
      colors: { barrel: "#b22222" },
    };
    const torch = prepareStationery(AutoMovieArchetypeTorch.create(pocket));
    assert.ok(Math.abs(archetypeExtent(torch.reader, "y").high - 0.12) <= 1e-12);
    assert.ok(
      Math.abs(archetypeExtent(torch.reader, "x", ["barrel"]).size - 0.022) <=
        1e-9,
    );
    assert.ok(Math.abs(torch.model.properties!.mass - 0.09) <= 1e-12);

    for (const [name, change] of Object.entries({
      "no length": { length: undefined },
      "no diameter": { diameter: undefined },
      "no head": { headDiameter: undefined },
      "no mass": { mass: undefined },
      "a maker's model": { model: "twoCellD" },
      "a narrow head": { headDiameter: 0.02 },
    } as const))
      assert.ok(
        !compiler.model.compile(
          AutoMovieArchetypeTorch.create({ ...pocket, ...change }),
        ).success,
        name,
      );
  });

  test("reports missing, nonpositive, out-of-range, overridden catalogue and unseeded inputs", (): void => {
    const base = AutoMovieArchetypeTorch.create({
      location: {
        file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
        line: 124,
        column: 18,
      },
      ...TORCH_INPUTS,
      model: "twoCellD",
    });

    for (const field of [
      "headLength",
      "switchOffset",
      "switchTravel",
    ] as const) {
      for (const value of [undefined, 0]) {
        const invalid = compiler.model.compile({
          ...base,
          draw: { ...base.draw, fixed: { ...base.draw.fixed, [field]: value } },
        });
        assert.ok(
          requireDrawnFaults(invalid).some(({ segments }) => segments.includes(field)),

          `${field}=${String(value)}`,
        );
      }
    }

    const headTooLong = compiler.model.compile(
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
          line: 152,
          column: 7,
        },
        ...TORCH_INPUTS,
        headLength: 0.254,
        model: "twoCellD",
      }),
    );
    assert.ok(
      requireDrawnFaults(headTooLong).some(({ segments }) =>

          segments.includes("headLength"),
        ),
    );

    const switchPastTail = compiler.model.compile(
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
          line: 170,
          column: 7,
        },
        ...TORCH_INPUTS,
        switchOffset: 0.23,
        model: "twoCellD",
      }),
    );
    requireDrawnFaults(switchPastTail);

    const travelTooDeep = compiler.model.compile(
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
          line: 184,
          column: 7,
        },
        ...TORCH_INPUTS,
        // Between the barrel's radius and its diameter: past the axis.
        switchTravel: 0.02,
        model: "twoCellD",
      }),
    );
    assert.ok(
      requireDrawnFaults(travelTooDeep).some(({ segments }) =>

          segments.includes("switchTravel"),
        ),
    );

    const catalogueOverride = compiler.model.compile(
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
          line: 202,
          column: 7,
        },
        ...TORCH_INPUTS,
        model: "twoCellD",
        length: 0.3,
      }),
    );
    assert.ok(
      requireDrawnFaults(catalogueOverride).some(({ segments }) =>

          segments.includes("length"),
        ),
    );

    const unseededNoModel = compiler.model.compile(
      AutoMovieArchetypeTorch.create({
        location: {
          file: "src/models/props/equipment/AutoMovieArchetypeTorch.test.ts",
          line: 221,
          column: 7,
        },
        ...TORCH_INPUTS,
      }),
    );
    requireDrawnFaults(unseededNoModel);
  });
});
