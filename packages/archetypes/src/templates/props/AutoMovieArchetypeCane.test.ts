import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { stationerySite } from "../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../internal/test/equipment-parts/assertPlantedOnGround";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCane } from "./AutoMovieArchetypeCane";

const HEIGHT = AutoMovieArchetypeCane.BANDS.height as IAutoMovieModelBand;

// The middle of 30 to 39 in is 0.8763 m. The foot of 14.29 mm radius reaches behind the shaft of
// 0.75 in, and the handle of 130 mm ends 120.5 mm before its axis.
test("stands the cane on its foot at the middle height", () =>
  assertObjectPart(AutoMovieArchetypeCane.part(), {
    kg: 0.39,
    size: [0.032, 0.8763, 0.0142875 + 0.120475],
    tolerance: 3e-4,
  }));

test("draws the published heights of the cane", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeCane.part(drawn), {
    height: { band: HEIGHT, read: ({ site }) => site("grip")[1] + 0.016 },
  }));

test("weighs a cane of stated sizes by its matter", () =>
  readObjects(
    {
      same: AutoMovieArchetypeCane.part({ handleLength: 0.13 }),
      low: AutoMovieArchetypeCane.part({ height: 0.8, tubeWall: 0.002 }),
      high: AutoMovieArchetypeCane.part({ height: 0.9, tubeWall: 0.002 }),
      told: AutoMovieArchetypeCane.part({ height: 0.9, kg: 0.5 }),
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
  const knob = AutoMovieArchetypePart.leaf({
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
  readObjects({ cane: AutoMovieArchetypeCane.part({ height: 0.9, handle: knob }) }, ({ site }) => {
    // Its base is at the back of the shaft, and its own length runs forward.
    const grip = site("cane", "grip");
    assertTriple(grip.at, [0, 0.884, 0.05 - 0.009525], "in the middle of the knob");
    assertTriple(grip.along, [0, 0, 1], "along the knob");
  });
  refusePart(
    AutoMovieArchetypeCane.part({ height: 0.9, handle: { ...knob, ports: {} } }),
    /handle.*no port "base"/,
  );
});

test("bears on the ground only while the cane is planted", () =>
  assertPlantedOnGround(AutoMovieArchetypeCane.part()));

test("sets the cane shaft diameter independently of the length and diameter of its grip", () => {
  const sizes = { height: 0.91, diameter: 0.022, handleDiameter: 0.036, handleLength: 0.144 };
  const cane = AutoMovieArchetypeCane.part({ ...sizes, kg: 0.48 });
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const products = readPartProducts(compiler, cane);
    assert.deepEqual(products.errors, []);
    const model = { affordances: products.sites! };
    const grip = stationerySite(model, "grip");
    assert.ok(grip.surface?.type === "line" && grip.surface.points.length >= 2);
    const [a, b] = [grip.surface.points[0]!, grip.surface.points.at(-1)!];
    assertNear(2 * grip.surface.radius, 0.036, "grip diameter");
    assertNear(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), 0.144, "grip length");
    assertNear(products.weight!.mass, 0.48, "cane mass");
  } finally {
    compiler.close();
  }
  readPartPieces(cane, (piece) => {
    assertNear(piece("shaft").x.size, 0.022, "mounted shaft");
    assertNear(piece("handle").y.size, 0.036, "mounted grip");
    assertNear(piece("handle").z.size, 0.144, "mounted handle");
    assertNear(piece("handle").y.high, 0.91, "top");
  });
  readObjects({ cane }, ({ site }) =>
    assertTriple(site("cane", "grip").at, [0, 0.892, 0.061], "handle over the shaft"));
});
