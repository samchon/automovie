import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bodyGrip } from "../../../internal/object-parts/bodyGrip";
import { declareObjectPart } from "../../../internal/object-parts/declareObjectPart";
import { rodPiece } from "../../../internal/object-parts/rodPiece";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../../internal/test/equipment-parts/assertPlantedOnGround";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCane as Cane } from "./AutoMovieArchetypeCane";

const HEIGHT = Cane.BANDS.height as IAutoMovieModelBand;

// The middle of 30 to 39 in is 0.8763 m. The foot of 14.29 mm radius reaches behind the shaft of
// 0.75 in, and the handle of 130 mm ends 120.5 mm before its axis.
test("stands the cane on its foot at the middle height", () =>
  assertObjectPart(Cane.part(), {
    kg: 0.39,
    size: [0.032, 0.8763, 0.0142875 + 0.120475],
    tolerance: 3e-4,
  }));

test("draws the published heights of the cane", () =>
  assertDrawnSizes((drawn) => Cane.part(drawn), {
    height: { band: HEIGHT, read: ({ site }) => site("grip")[1] + 0.016 },
  }));

test("weighs a cane of stated sizes by its matter", () =>
  readObjects(
    {
      same: Cane.part({ handleLength: 0.13 }),
      low: Cane.part({ height: 0.8, tubeWall: 0.002 }),
      high: Cane.part({ height: 0.9, tubeWall: 0.002 }),
      told: Cane.part({ height: 0.9, kg: 0.5 }),
    },
    ({ weigh }) => {
      const kg: number = weigh("same").mass;
      assert.ok(Math.abs(kg - 0.39) <= 0.01, `${kg} kg`);
      // 0.1 m more of an aluminium tube of 19.05 mm with a wall of 2 mm.
      const more: number = Math.PI * (0.009525 * 0.009525 - 0.007525 * 0.007525) * 0.1 * 2712;
      assert.ok(Math.abs(weigh("high").mass - weigh("low").mass - more) <= 1e-9);
      assert.ok(Math.abs(weigh("told").mass - 0.5) <= 1e-9);
    },
  ));

test("holds the cane by another handle", () => {
  const knob = declareObjectPart({
    pieces: { knob: rodPiece(0.02, 0.1, { matter: "wood", at: [0, 0.05, 0] }) },
    sites: { grip: bodyGrip([0, 0.05, 0], "y+z", 0.1, 0.02, { matter: "wood" }) },
  });
  readObjects({ cane: Cane.part({ height: 0.9, handle: knob }) }, ({ site }) => {
    // Its base is at the back of the shaft, and its own length runs forward.
    const grip = site("cane", "grip");
    assertTriple(grip.at, [0, 0.884, 0.05 - 0.009525], "in the middle of the knob");
    assertTriple(grip.along, [0, 0, 1], "along the knob");
  });
});

test("bears on the ground only while the cane is planted", () =>
  assertPlantedOnGround(Cane.part()));
