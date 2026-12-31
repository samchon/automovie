import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { stationerySite } from "../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { assertPlantedOnGround } from "../../internal/test/equipment-parts/assertPlantedOnGround";
import { prepareMobilityAid } from "../../internal/test/equipment-parts/prepareMobilityAid";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { AutoMovieArchetypeAxillaryCrutch } from "./AutoMovieArchetypeAxillaryCrutch";

// The middle of 45 to 61 in is 1.3462 m, and the pad is wider and deeper than everything below it.
test("stands the underarm crutch on its foot at the middle length", () =>
  assertObjectPart(AutoMovieArchetypeAxillaryCrutch.part(), { kg: 1, size: [0.06, 1.3462, 0.18], tolerance: 2e-4 }));

test("draws the published lengths of the underarm crutch under its pad", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeAxillaryCrutch.part(drawn), {
    length: { band: AutoMovieArchetypeAxillaryCrutch.BANDS.length, read: ({ site }) => site("pad")[1] },
  }));

test("keeps the handgrip of the underarm crutch at its own height", () =>
  readObjects(
    { short: AutoMovieArchetypeAxillaryCrutch.part({ length: 1.2 }), long: AutoMovieArchetypeAxillaryCrutch.part({ length: 1.5, gripHeight: 0.9 }) },
    ({ site }) => {
      for (const [id, height, length] of [["short", 0.81, 1.2], ["long", 0.9, 1.5]] as const) {
        const grip = site(id, "grip");
        assertTriple(grip.at, [0, height, 0], `${id}: between the rails`);
        assertTriple(grip.along, [0, 0, 1], `${id}: along the handgrip`);
        const pad = site(id, "pad");
        assertTriple(pad.at, [0, length, 0], `${id}: on top of the pad`);
        assertTriple(pad.out, [0, 1, 0], `${id}: it bears upward`);
      }
    },
  ));

test("weighs the underarm crutch by its matter and its tubes by their wall", () =>
  readObjects(
    { same: AutoMovieArchetypeAxillaryCrutch.part({ length: 1.3462 }), thin: AutoMovieArchetypeAxillaryCrutch.part({ tubeWall: 0.0015 }) },
    ({ weigh }) => {
      const { mass } = weigh("same");
      assert.ok(Math.abs(mass - 1) <= 0.03, `${mass} kg`);
      assert.ok(weigh("thin").mass < 0.75 * mass, "a thinner wall weighs less");
    },
  ));

test("bears on the ground only while the underarm crutch is planted", () =>
  assertPlantedOnGround(AutoMovieArchetypeAxillaryCrutch.part()));

test("fits the underarm crutch pad to the rails above a separately sized handgrip", () => {
  const sizes = {
    length: 1.4, diameter: 0.024, gripHeight: 0.85, gripDiameter: 0.032, gripLength: 0.12,
    padDepth: 0.07, padHeight: 0.05, padWidth: 0.2, splitHeight: 0.46, railHeight: 0.61,
  };
  const colors = { frame: "#455367", handgrip: "#141e1b", pad: "#8e754b" };
  const { reader, model } = prepareMobilityAid(equipment.AutoMovieArchetypeAxillaryCrutch.create({ ...sizes, mass: 1.1, colors }), 1.1, colors, {
    frame: ["shaft", "frontFork", "backFork", "frontRail", "backRail"],
    handgrip: ["handgrip"],
    pad: ["pad"],
  });
  assertNear(archetypeExtent(reader, "y", ["shaft"]).high, 0.46, "fork");
  assertNear(archetypeExtent(reader, "x", ["shaft"]).size, 0.024, "shaft");
  assertNear(archetypeExtent(reader, "y", ["frontRail"]).low, 0.61, "rail");
  assertNear(archetypeExtent(reader, "y", ["pad"]).low, 1.35, "pad underside");
  assertNear(stationerySite(model, "pad").frame.translation.y, 1.4, "pad top");
  assertNear(stationerySite(model, "grip").frame.translation.y, 0.85, "grip height");
  assert.equal(stationerySite(model, "grip").aperture, 0.032);
  assert.equal(stationerySite(model, "grip").length, 0.12);
  assert.equal(stationerySite(model, "pad").width, 0.07);
  assert.equal(stationerySite(model, "pad").depth, 0.2);
  const crutch = AutoMovieArchetypeAxillaryCrutch.part({ ...sizes, kg: 1.1 });
  readPartPieces(crutch, (piece) => {
    assertNear(piece("shaft").y.high, 0.46, "shaft top");
    assertNear(piece("shaft").x.size, 0.024, "shaft width");
    for (const side of ["front", "back"]) {
      const rail = piece(`${side}Rail`);
      const bend = piece(`${side}Bend`);
      assertNear(rail.y.low, 0.61, "first bend");
      assertNear(rail.y.high, 1.35, "pad support");
      assertNear(bend.z.low, rail.z.low, "bend meets rail");
      assertNear(bend.z.high, rail.z.high, "bend meets rail");
    }
    assertNear(piece("frontRail").z.low, 0.06, "forward grip end");
    assertNear(piece("backRail").z.high, -0.06, "rear grip end");
    assertNear(piece("handgrip").x.size, 0.032, "grip diameter");
    assertNear(piece("handgrip").z.size, 0.12, "grip length");
    const pad = piece("pad");
    assertTriple([pad.x.size, pad.y.size, pad.z.size], [0.07, 0.05, 0.2], "pad");
  });
  readObjects({ crutch }, ({ weigh }) => assertNear(weigh("crutch").mass, 1.1, "measured mass"));
});
