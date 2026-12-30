import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../../internal/test/equipment-parts/assertPlantedOnGround";
import { prepareMobilityAid } from "../../../internal/test/equipment-parts/prepareMobilityAid";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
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
  const knob = A.leaf({
    element: {
      shape: { type: "cylinder", radius: 0.02, height: 0.1 },
      material: "wood", color: "#804020", weight: { type: "measured", kg: 0.08 },
    },
    ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
    sites: {
      grip: {
        frame: { xyz: [0, 0.05, 0], xyzw: [0.5, 0.5, 0.5, 0.5] },
        surface: { type: "span", length: 0.1, radius: 0.02 },
        material: "wood",
      },
    },
  });
  readObjects({ cane: Cane.part({ height: 0.9, handle: knob }) }, ({ site }) => {
    // Its base is at the back of the shaft, and its own length runs forward.
    const grip = site("cane", "grip");
    assertTriple(grip.at, [0, 0.884, 0.05 - 0.009525], "in the middle of the knob");
    assertTriple(grip.along, [0, 0, 1], "along the knob");
  });
  refusePart(
    Cane.part({ height: 0.9, handle: { ...knob, ports: {} } }),
    /handle.*no port "base"/,
  );
});

test("bears on the ground only while the cane is planted", () =>
  assertPlantedOnGround(Cane.part()));

test("sets the cane shaft diameter independently of the length and diameter of its grip", () => {
  const sizes = { height: 0.91, diameter: 0.022, handleDiameter: 0.036, handleLength: 0.144 };
  const colors = { shaft: "#4c453c", handle: "#1b2d31" };
  const { reader, model } = prepareMobilityAid(
    Cane.create({ sizes: "specimen", ...sizes, mass: 0.48, colors }), 0.48, colors,
    { shaft: ["shaft"], handle: ["handle"] },
  );
  assertNear(archetypeExtent(reader, "x", ["shaft"]).size, 0.022, "shaft");
  assertNear(archetypeExtent(reader, "y").high, 0.91, "top");
  assert.equal(stationerySite(model, "grip").aperture, 0.036);
  assert.equal(stationerySite(model, "grip").length, 0.144);
  const cane = Cane.part(sizes);
  readPartPieces(cane, (piece) => {
    assertNear(piece("shaft").x.size, 0.022, "mounted shaft");
    assertNear(piece("handle").y.size, 0.036, "mounted grip");
    assertNear(piece("handle").z.size, 0.144, "mounted handle");
  });
  readObjects({ cane }, ({ site }) =>
    assertTriple(site("cane", "grip").at, [0, 0.892, 0.061], "handle over the shaft"));
});
