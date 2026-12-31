import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";

test("declares a saucepan with single handle and optional sliding lid", () => {
  const open = AutoMovieArchetypeCookingPot.part();
  assert.equal(open.type, "assembly");
  assert.equal(open.totalKg, AutoMovieArchetypeCookingPot.SIZES.saucepan.mass);
  assert.ok(open.uses.body && open.uses.handle);
  assert.ok(open.sites?.rest && open.sites.inside && open.sites.mouth && open.sites.edge && open.sites.grip);
  assert.equal(open.controls, undefined);

  const lidded = AutoMovieArchetypeCookingPot.part({ lid: true, lift: 0.15 });
  assert.ok(lidded.uses.lid && lidded.joins.lid?.type === "slide");
  assert.ok(lidded.controls?.lid && lidded.sites?.lidGrip);
});

test("declares a stockpot with two side handles and standalone lid helper", () => {
  const stockpot = AutoMovieArchetypeCookingPot.part({ kind: "stockpot" });
  assert.equal(stockpot.totalKg, AutoMovieArchetypeCookingPot.SIZES.stockpot.mass);
  assert.ok(stockpot.uses.leftHandle && stockpot.uses.rightHandle);
  assert.ok(stockpot.sites?.leftGrip && stockpot.sites.rightGrip);

  const lid = AutoMovieArchetypeCookingPot.lid({ diameter: 0.22 });
  assert.equal(lid.type, "assembly");
  assert.ok(lid.sites?.lidGrip && lid.sites.seat);
});
