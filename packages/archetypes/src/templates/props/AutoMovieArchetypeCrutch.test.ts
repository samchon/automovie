import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { stationerySite } from "../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../internal/test/equipment-parts/assertPlantedOnGround";
import { prepareMobilityAid } from "../../internal/test/equipment-parts/prepareMobilityAid";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { AutoMovieArchetypeCrutch } from "./AutoMovieArchetypeCrutch";

const INCH = 0.0254;

// The handle stands at 33.9 in, the middle of 29.8 to 38 in, and the band 18.9 mm over and under
// the cuff's middle 9 in above. The post's back is 71 mm behind the shaft's axis, the handle's
// end 4.25 in before it, and the band of 5.6 mm goes round an opening of 3.5 in.
test("stands the forearm crutch on its foot at the middle height", () =>
  assertObjectPart(AutoMovieArchetypeCrutch.part(), {
    kg: 0.5528,
    size: [3.5 * INCH + 0.0112, 42.9 * INCH + 0.0189, 0.071 + 4.25 * INCH],
    tolerance: 1e-3,
  }));

test("draws the published heights of the forearm crutch", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeCrutch.part(drawn), {
    height: { band: AutoMovieArchetypeCrutch.BANDS.height, read: ({ site }) => site("grip")[1] },
  }));

test("opens the cuff before its post over the handle", () =>
  readObjects({ crutch: AutoMovieArchetypeCrutch.part({ height: 0.9 }) }, ({ site }) => {
    const grip = site("crutch", "grip");
    assertTriple(grip.at, [0, 0.9, 2.125 * INCH], "middle of the handle");
    assertTriple(grip.along, [0, 0, 1], "along the handle");
    // The opening's back is where the front of the post is, 60 mm less 11 mm behind the axis.
    const cuff = site("crutch", "cuff");
    assertTriple(cuff.at, [0, 0.9 + 9 * INCH, -0.049 + 1.75 * INCH], "cuff");
    assertTriple(cuff.out, [0, 1, 0], "the arm goes down through it");
    assertTriple(site("crutch", "tip").out, [0, -1, 0], "the tip faces the ground");
  }));

test("weighs the forearm crutch of the published sizes by its matter", () =>
  readObjects({ same: AutoMovieArchetypeCrutch.part({ shaft: 0.011 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.5528) <= 0.012, `${mass} kg`);
  }));

test("bears on the ground only while the forearm crutch is planted", () =>
  assertPlantedOnGround(AutoMovieArchetypeCrutch.part()));

test("places a forearm crutch cuff, ferrule and grip from independent measurements", () => {
  const sizes = {
    height: 0.88, rise: 0.21, shaft: 0.01, baseHeight: 0.05, baseRadius: 0.019,
    cuffDiameter: 0.09, cuffSection: 0.006, topSetback: 0.07, handleDiameter: 0.034, handleLength: 0.12,
  };
  const colors = { tip: "#1c2530", frame: "#9097a1", handle: "#473622", cuff: "#474747" };
  const { reader, model } = prepareMobilityAid(equipment.AutoMovieArchetypeCrutch.create({ ...sizes, mass: 0.62, colors }), 0.62, colors, {
    tip: ["tip"], frame: ["shaft", "cuffPost"], handle: ["handle"], cuff: ["cuff"],
  });
  assertNear(archetypeExtent(reader, "x", ["tip"]).size, 0.038, "foot width");
  assertNear(archetypeExtent(reader, "y", ["tip"]).high, 0.05, "foot top");
  assertNear(archetypeExtent(reader, "x", ["shaft"]).size, 0.02, "shaft");
  assertNear(stationerySite(model, "grip").frame.translation.y, 0.88, "grip");
  assertNear(stationerySite(model, "cuff").frame.translation.y, 1.09, "cuff");
  assert.equal(stationerySite(model, "grip").aperture, 0.034);
  assert.equal(stationerySite(model, "grip").length, 0.12);
  const setback = prepareMobilityAid(
    equipment.AutoMovieArchetypeCrutch.create({ ...sizes, topSetback: 0.09, mass: 0.62, colors }), 0.62, colors,
    { tip: ["tip"], frame: ["shaft", "cuffPost"], handle: ["handle"], cuff: ["cuff"] },
  );
  const cuffAt = stationerySite(model, "cuff").frame.translation;
  const moved = stationerySite(setback.model, "cuff").frame.translation;
  assertTriple([moved.x - cuffAt.x, moved.y - cuffAt.y, moved.z - cuffAt.z], [0, 0, -0.02], "cuff setback");
  assert.deepEqual(stationerySite(setback.model, "grip").frame, stationerySite(model, "grip").frame);
  const crutch = AutoMovieArchetypeCrutch.part({ ...sizes, tubeWall: 0.0015 });
  readPartPieces(crutch, (piece) => {
    assertNear(piece("foot").y.high, 0.05, "ferrule height");
    assertNear(piece("foot").x.size, 0.038, "ferrule diameter");
    assertNear(piece("shaft").y.low, 0.009, "foot seat");
    assertNear(piece("shaft").y.high, 0.88, "handle junction");
    assertNear(piece("cuffStem").y.low, 1.0738, "stem meets the inclined post");
    assertNear(piece("handle").x.size, 0.034, "grip diameter");
    assertNear(piece("handle").z.size, 0.12, "grip length");
    assertNear(piece("cuffStem").y.size, 0.0324, "band height");
    assertNear(piece("cuffStem").z.low, -0.08, "back of post");
  });
  readObjects({
    crutch,
    thick: AutoMovieArchetypeCrutch.part({ ...sizes, tubeWall: 0.0025 }),
    weighed: AutoMovieArchetypeCrutch.part({ ...sizes, kg: 0.62 }),
  }, ({ site, weigh }) => {
    assertTriple(site("crutch", "grip").at, [0, 0.88, 0.06], "grip");
    assertTriple(site("crutch", "cuff").at, [0, 1.09, -0.015], "opening");
    assert.ok(weigh("crutch").mass < weigh("thick").mass);
    assertNear(weigh("weighed").mass, 0.62, "weighed crutch");
  });
});

test("mounts the forearm crutch handle at the shaft and forwards its own off-centre grip", () => {
  const handle = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: 0.018, height: 0.15 },
      material: "wood", color: "#7c6543", weight: { type: "measured", kg: 0.08 },
    },
    ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
    sites: {
      grip: {
        frame: { xyz: [0, 0.085, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "round", radius: 0.018 },
      },
    },
  });
  readObjects({ held: AutoMovieArchetypeCrutch.part({ height: 0.85, handle }) }, ({ site }) => {
    const grip = site("held", "grip");
    assertTriple(grip.at, [0, 0.85, 0.085], "supplied grip");
    assertTriple(grip.out, [0, 0, 1], "facing along the handle");
  });
  refusePart(
    AutoMovieArchetypeCrutch.part({ height: 0.85, handle: { ...handle, ports: {} } }),
    /handle.*no port "base"/,
  );
});
