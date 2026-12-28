import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeWeightPlate } from "./AutoMovieArchetypeWeightPlate";

const bumper = {
  diameter: GYM_INPUTS.weightPlate.diameter,
  thickness: GYM_INPUTS.weightPlate.thickness,
  bore: GYM_INPUTS.weightPlate.bore,
  massKg: GYM_INPUTS.weightPlate.mass,
  material: GYM_INPUTS.weightPlate.material,
} as const satisfies AutoMovieArchetypeWeightPlate.IPartParams;

const change = {
  diameter: 0.16,
  thickness: 0.012,
  bore: 0.05,
  massKg: 1.25,
  material: "iron",
} as const satisfies AutoMovieArchetypeWeightPlate.IPartParams;

const grip = {
  diameter: GYM_INPUTS.gripPlate.diameter,
  thickness: GYM_INPUTS.gripPlate.thickness,
  bore: GYM_INPUTS.gripPlate.bore,
  massKg: GYM_INPUTS.gripPlate.mass,
  material: GYM_INPUTS.gripPlate.material,
  openings: GYM_INPUTS.gripPlate.openings,
} as const satisfies AutoMovieArchetypeWeightPlate.IPartParams;

describe("AutoMovieArchetypeWeightPlate", (): void => {
  test("stands each plate on its rim, runs bore to next, fits a barbell sleeve, and exposes grip mouths", (): void => {
    const parts = {
      bumper: AutoMovieArchetypeWeightPlate.part(bumper),
      change: AutoMovieArchetypeWeightPlate.part(change),
      grip: AutoMovieArchetypeWeightPlate.part(grip),
      bar: AutoMovieArchetypeBarbell.part({ kind: "mens" }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [
        ["bumper", bumper],
        ["change", change],
        ["grip", grip],
      ] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.min.y, 0, `${key} on floor`);
        assertNear(extent.max.y - extent.min.y, params.diameter, `${key} diameter`);
        assertNear(extent.max.z - extent.min.z, params.thickness, `${key} thickness`);
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);

        const bore = fixture.port(key, "bore");
        const next = fixture.port(key, "next");
        assertNear(next.at[2] - bore.at[2], params.thickness, `${key} bore-to-next`);
        for (const [name, seat] of [
          ["bore", bore],
          ["next", next],
        ] as const) {
          assertNear(seat.at[1], params.diameter / 2, `${key} ${name} axis`);
          assertNear(seat.out[2], 1, `${key} ${name} along +Z`);
        }
      }

      for (const [id, side] of [
        ["leftSleeveMount", 1],
        ["rightSleeveMount", -1],
      ] as const) {
        const sleeve = fixture.port("bar", id);
        assertNear(sleeve.out[0], side, `${id} runs out of the bar`);
      }

      for (const [ids, away, rise] of [
        [["leftRimEdge", "rightRimEdge"], grip.diameter / 2, 0],
        [["leftMouth", "rightMouth"], (grip.openings.outer + grip.diameter / 2) / 2, grip.openings.rise],
      ] as const) {
        const angle = (rise * Math.PI) / 180;
        ids.forEach((id, index) => {
          const side = index === 0 ? 1 : -1;
          const seat = fixture.port("grip", id);
          assertNear(seat.at[0], side * away * Math.cos(angle), `${id} x`);
          assertNear(seat.at[1], grip.diameter / 2 + away * Math.sin(angle), `${id} y`);
          assertNear(seat.out[0], side * Math.cos(angle), `${id} faces out`);
        });
      }

      assert.ok(fixture.sites("bumper").every((id) => !id.endsWith("Mouth")));
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ bumper: parts.bumper, change: parts.change, grip: parts.grip });
  });
});
