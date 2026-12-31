import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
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

test("keeps the lid stem ratio symbolic and seats the plate on the lip", () => {
  const lid = AutoMovieArchetypeCookingPot.lid({
    diameter: 0.22,
    wall: 0.004,
    lip: 0.012,
    plate: 0.002,
    kg: 0.4,
  });
  assert.equal(lid.totalKg, 0.4);
  assert.deepEqual(lid.sites?.seat, { use: "plate", name: "seat" });
  assert.deepEqual(lid.sites?.lidGrip, { use: "knob", name: "lidGrip" });
  assert.equal(lid.controls, undefined);
  const stem = lid.uses.stem?.part;
  assert.ok(stem?.type === "leaf" && stem.element.shape.type === "tube");
  const { knob } = AutoMovieArchetypeCookingPot.BUILDS.saucepan.lid;
  assert.deepEqual(stem.element.shape.stations.map(({ outer }) => outer), [
    { operator: "*", left: { operator: "*", left: 0.5, right: knob.neck }, right: knob.diameter },
    { operator: "*", left: { operator: "*", left: 0.5, right: knob.neck }, right: knob.diameter },
  ]);
  readPartPieces(lid, (extent) => {
    assertNear(extent("lip").x.size, 0.21, "rim minus both walls and clearances");
    assertNear(extent("plate").y.low, 0.012, "seat height");
    assertNear(extent("stem").y.low, 0.014, "plate top");
    assertNear(extent("stem").x.size, 0.017, "stem diameter");
    assertNear(extent("knob").y.low, 0.028, "stem top");
  });
});

test("requires diameter, height and mass for specimen cooking pots and supports grip override", () => {
  const missing = AutoMovieArchetypeCookingPot.part({
    sizes: "specimen",
    kind: "stockpot",
    height: 0.24,
    mass: 3.1,
  });
  assert.equal(missing.draw?.limits?.diameter?.required, true);
  assert.equal(missing.draw?.limits?.diameter?.source, "The specimen has a diameter.");
  assert.equal(missing.draw?.fixed?.diameter, undefined);
  const custom = AutoMovieArchetypeCookingPot.part({
    sizes: "specimen",
    kind: "saucepan",
    diameter: 0.2,
    height: 0.09,
    mass: 1.4,
    handleLength: 0.21,
    grip: 0.02,
  });
  assert.equal(custom.totalKg, 1.4);
  assert.equal(custom.draw?.fixed?.diameter, 0.2);
});
