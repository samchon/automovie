import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { prepareMobilityAid } from "../../../internal/test/equipment-parts/prepareMobilityAid";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLongCane } from "./AutoMovieArchetypeLongCane";

// The rolling tip is 1.85 times as wide as the shaft of 13 mm, and wider than the grip.
test("stands the long cane on its rolling tip", () =>
  assertObjectPart(AutoMovieArchetypeLongCane.part(), {
    kg: 0.2,
    size: [0.02405, 1.22, 0.02405],
    tolerance: 2e-4,
  }));

test("draws the published lengths of the long cane", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeLongCane.part(drawn), {
    length: { band: AutoMovieArchetypeLongCane.BANDS.length, read: ({ extent }) => extent.max.y },
  }));

test("holds the long cane below its top and points its tip at the ground", () =>
  readObjects({ cane: AutoMovieArchetypeLongCane.part({ length: 1.4, gripLength: 0.25 }) }, ({ site, weigh }) => {
    const grip = site("cane", "grip");
    assertTriple(grip.at, [0, 1.275, 0], "middle of the grip");
    assertTriple(grip.along, [0, 1, 0], "along the shaft");
    const tip = site("cane", "tip");
    assertTriple(tip.at, [0, 0, 0], "tip");
    assertTriple(tip.out, [0, -1, 0], "it faces the ground");
    assert.ok(weigh("cane").mass > 0.2, "a longer cane is heavier than the reference");
  }));

test("weighs the long cane of the reference sizes by its matter", () =>
  readObjects({ same: AutoMovieArchetypeLongCane.part({ length: 1.22 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.2) <= 0.005, `${mass} kg`);
  }));

test("refuses a grip that is thinner than the shaft of the long cane", () =>
  refusePart(AutoMovieArchetypeLongCane.part({ diameter: 0.013, gripDiameter: 0.012 }), /crosses itself/));

test("ends the long cane foot at the stated height and weighs the shaft by the wall", () => {
  const sizes = { length: 1.3, diameter: 0.014, gripLength: 0.24, gripDiameter: 0.024, foot: 0.32 };
  const colors = { shaft: "#e9e3ea", handle: "#273831", foot: "#9e212d" };
  const { reader, model } = prepareMobilityAid(
    AutoMovieArchetypeLongCane.create({ ...sizes, mass: 0.28, colors }), 0.28, colors,
    { shaft: ["white"], handle: ["handle"], foot: ["shaft"] },
  );
  assertNear(archetypeExtent(reader, "y", ["shaft"]).high, 0.32, "red foot");
  assertNear(archetypeExtent(reader, "x", ["white"]).size, 0.014, "shaft");
  assertNear(archetypeExtent(reader, "y", ["handle"]).high, 1.3, "cap");
  assert.equal(stationerySite(model, "grip").aperture, 0.024);
  assert.equal(stationerySite(model, "grip").length, 0.24);
  const thin = AutoMovieArchetypeLongCane.part({ ...sizes, tubeWall: 0.001 });
  readPartPieces(thin, (piece) => {
    assertNear(piece("footTube").y.high, 0.32, "end of foot");
    assertNear(piece("white").y.low, 0.32, "start of shaft");
    assertNear(piece("white").x.size, 0.014, "white tube");
    assertNear(piece("handle").x.size, 0.024, "palm");
  });
  readObjects({
    thin,
    thick: AutoMovieArchetypeLongCane.part({ ...sizes, tubeWall: 0.002 }),
    weighed: AutoMovieArchetypeLongCane.part({ ...sizes, kg: 0.28 }),
  }, ({ site, weigh }) => {
    assertTriple(site("thin", "grip").at, [0, 1.18, 0], "grip centre");
    assert.ok(weigh("thin").mass < weigh("thick").mass);
    assertNear(weigh("weighed").mass, 0.28, "weighed cane");
  });
});
