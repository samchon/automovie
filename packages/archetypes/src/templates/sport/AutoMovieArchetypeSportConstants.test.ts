import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBasketballHoop } from "./AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeBowlingLane } from "./AutoMovieArchetypeBowlingLane";
import { AutoMovieArchetypeCueTable } from "./AutoMovieArchetypeCueTable";
import { AutoMovieArchetypePadelCourt } from "./AutoMovieArchetypePadelCourt";
import { AutoMovieArchetypeShuttlecock } from "./AutoMovieArchetypeShuttlecock";
import { AutoMovieArchetypeSquashCourt } from "./AutoMovieArchetypeSquashCourt";
import { AutoMovieArchetypeTableTennisTable } from "./AutoMovieArchetypeTableTennisTable";
import { AutoMovieArchetypeTennisNet } from "./AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVaultingTable } from "./AutoMovieArchetypeVaultingTable";
import { AutoMovieArchetypeVolleyballNet } from "./AutoMovieArchetypeVolleyballNet";

test("Sport court and shuttlecock templates expose their published UNITS, BANDS, REFERENCE, COLORS, PINS, BUILD and CHOICES", () => {
  assert.equal(AutoMovieArchetypeBasketballHoop.REFERENCE.mass, 40);
  assert.ok(AutoMovieArchetypeBasketballHoop.BANDS.height !== undefined);
  assert.equal(AutoMovieArchetypeBasketballHoop.UNITS.halfSector, "degrees");

  assert.equal(AutoMovieArchetypeBowlingLane.PINS.length, 10);
  assert.equal(AutoMovieArchetypeBowlingLane.REFERENCE.mass, 1000);
  assert.equal(AutoMovieArchetypeBowlingLane.UNITS.width, "m");
  assert.ok(AutoMovieArchetypeBowlingLane.COLORS.lane.startsWith("#"));

  assert.equal(AutoMovieArchetypeCueTable.REFERENCE.mass, 300);
  assert.ok(AutoMovieArchetypeCueTable.BANDS.ballDiameter !== undefined);
  assert.equal(AutoMovieArchetypeCueTable.UNITS.nose, "");
  assert.ok(AutoMovieArchetypeCueTable.COLORS.cloth.startsWith("#"));

  assert.equal(AutoMovieArchetypePadelCourt.REFERENCE.length, 20);
  assert.equal(AutoMovieArchetypePadelCourt.UNITS.netDensity, "");
  assert.ok(AutoMovieArchetypePadelCourt.COLORS.glass.startsWith("#"));

  assert.equal(AutoMovieArchetypeShuttlecock.UNITS.mass, "kg");
  assert.ok(AutoMovieArchetypeShuttlecock.BANDS.corkDiameter !== undefined);
  assert.equal(AutoMovieArchetypeShuttlecock.REFERENCE.rootWidth, 0.0024);

  assert.equal(AutoMovieArchetypeSquashCourt.REFERENCE.length, 9.75);
  assert.equal(AutoMovieArchetypeSquashCourt.UNITS.mass, "kg");
  assert.ok(AutoMovieArchetypeSquashCourt.COLORS.tin.startsWith("#"));

  assert.equal(AutoMovieArchetypeTableTennisTable.REFERENCE.length, 2.74);
  assert.equal(AutoMovieArchetypeTableTennisTable.UNITS.netDensity, "");

  assert.equal(AutoMovieArchetypeTennisNet.BUILD.cord, 0.008);
  assert.equal(AutoMovieArchetypeTennisNet.REFERENCE.mass, 30);
  assert.ok(AutoMovieArchetypeTennisNet.BANDS.width !== undefined);
  assert.equal(AutoMovieArchetypeTennisNet.UNITS.bar, "m");

  assert.deepEqual(AutoMovieArchetypeVaultingTable.CHOICES.kind, ["men", "women"]);
  assert.ok(AutoMovieArchetypeVaultingTable.BANDS.men.height !== undefined);
  assert.ok(AutoMovieArchetypeVaultingTable.COLORS.top.startsWith("#"));
  assert.equal(AutoMovieArchetypeVaultingTable.REFERENCE.mass, 80);

  assert.deepEqual(AutoMovieArchetypeVolleyballNet.CHOICES.net, ["men", "women"]);
  assert.equal(AutoMovieArchetypeVolleyballNet.BUILD.side, 4.5);
  assert.ok(AutoMovieArchetypeVolleyballNet.BANDS.width !== undefined);
  assert.equal(AutoMovieArchetypeVolleyballNet.REFERENCE.mass, 40);
});
