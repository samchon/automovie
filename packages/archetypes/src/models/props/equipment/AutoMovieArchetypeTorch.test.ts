import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TORCH_INPUTS } from "../../../executable/cases/internal/TORCH_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeTorch } from "./AutoMovieArchetypeTorch";

describe("AutoMovieArchetypeTorch", (): void => {
  test("stands on its tail with the lens up and the switch raised from the barrel by its travel", (): void => {
    const torch = prepareStationery(
      AutoMovieArchetypeTorch.create({
        source: "specimen",
        length: 0.12,
        diameter: 0.022,
        headDiameter: 0.03,
        headLength: 0.03,
        mass: 0.09,
        switchOffset: 0.02,
        switchTravel: 0.002,
        switchDiameter: 0.008,
      }),
    );
    const near = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}`);
    const barrel = archetypeExtent(torch.reader, "y", ["barrel"]);
    near(barrel.low, 0, "tail");
    near(barrel.high, 0.09, "barrel");
    const head = archetypeExtent(torch.reader, "y", ["head"]);
    near(head.low, 0.09, "neck");
    near(head.high, 0.12, "lens end");
    near(archetypeExtent(torch.reader, "x", ["head"]).size, 0.03, "head");
    near(torch.model.properties!.mass, 0.09, "mass");

    const grip = stationerySite(torch.model, "grip");
    near(grip.frame.translation.y, 0.045, "grip");
    assert.equal(grip.length, 0.09);
    assert.equal(grip.aperture, 0.022);

    const up = { x: 0, y: 1, z: 0 };
    const lens = stationerySite(torch.model, "lens");
    near(lens.frame.translation.y, 0.12, "lens");
    near(
      AutoMovieGeometryQuaternion.rotateVector(lens.frame.rotation, up).y,
      1,
      "lens upward",
    );

    const button = stationerySite(torch.model, "switch");
    near(button.frame.translation.y, 0.07, "switch height");
    near(button.frame.translation.z, 0.013, "switch raised");
    near(
      archetypeExtent(torch.reader, "z", ["button"]).high,
      0.013,
      "the button is drawn where it is pressed",
    );
    assert.equal(button.travel, 0.002);
    near(
      AutoMovieGeometryQuaternion.rotateVector(button.frame.rotation, up).z,
      1,
      "switch outward",
    );
  });

  test("names a head as long as the light, a switch past the tail or the axis, and a head narrower than the barrel", (): void => {
    for (const [change, reason] of [
      [{ headLength: 0.254 }, "The head leaves a positive barrel length."],
      [
        { switchOffset: 0.23 },
        "The switch lies on the barrel above the tail.",
      ],
      [
        // Between the barrel's radius and its diameter.
        { switchTravel: 0.02 },
        "The pressed switch stays short of the barrel's axis.",
      ],
      [
        {
          source: "specimen",
          model: undefined,
          length: 0.254,
          diameter: 0.04,
          headDiameter: 0.03,
          mass: 0.8,
        },
        "The head is at least as wide as the barrel.",
      ],
    ] satisfies [Partial<AutoMovieArchetypeTorch.IParams>, string][])
      assertArchetypeFault(
        AutoMovieArchetypeTorch.create({
          ...TORCH_INPUTS,
          model: "twoCellD",
          ...change,
        }),
        reason,
      );
  });
});
