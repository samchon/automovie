import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBarHospitality } from "./AutoMovieArchetypeBarHospitality";

test("declares a cocktail shaker with optional pouring stream control", () => {
  const plain = AutoMovieArchetypeBarHospitality.part();
  assert.equal(plain.type, "assembly");
  assert.equal(plain.totalKg, AutoMovieArchetypeBarHospitality.REFERENCE.cocktailShaker.mass);
  assert.ok(plain.uses.tin && plain.uses.strainer && plain.uses.strainerPlate && plain.uses.neck);
  assert.ok(plain.sites?.tinGrip && plain.sites.capSeat && plain.sites.strainerTop && plain.sites.mouth);
  assert.equal(plain.controls, undefined);

  const pouring = AutoMovieArchetypeBarHospitality.part({
    kind: "cocktailShaker",
    stream: { flow: 0.0001, speed: 0.8, falls: 0.2, color: "#cc4422" },
  });
  assert.ok(pouring.uses.drink && pouring.joins.drink && pouring.controls?.pouring);
});

test("declares shaker cap, tamper and espresso machine with controls and optional tamper omission", () => {
  const cap = AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap" });
  assert.equal(cap.totalKg, AutoMovieArchetypeBarHospitality.REFERENCE.shakerCap.mass);
  assert.ok(cap.sites?.grip && cap.sites.seat);

  const tamper = AutoMovieArchetypeBarHospitality.part({ kind: "tamper", kg: 0.6 });
  assert.equal(tamper.totalKg, 0.6);
  assert.ok(tamper.sites?.tamper && tamper.sites.seat);

  const machine = AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine" });
  assert.equal(machine.totalKg, AutoMovieArchetypeBarHospitality.REFERENCE.espressoMachine.mass);
  assert.ok(
    machine.controls?.portafilter &&
      machine.controls.steamWand &&
      machine.controls.brewButton &&
      machine.controls.tamperLift,
  );
  assert.ok(machine.sites?.groupHead && machine.sites.portafilterGrip && machine.sites.cupTop && machine.sites.tamper);

  const bare = AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", tamper: false });
  assert.equal(bare.uses.tamper, undefined);
  assert.equal(bare.controls?.tamperLift, undefined);

  const brewing = AutoMovieArchetypeBarHospitality.part({
    kind: "espressoMachine",
    stream: { flow: 0.00005, speed: 0.6, falls: 0.15, color: "#4a2511" },
  });
  assert.ok(brewing.controls?.pouring);
  const portafilter = brewing.uses.portafilter?.part;
  assert.ok(portafilter && typeof portafilter === "object" && "type" in portafilter && portafilter.type === "assembly");
  assert.equal(portafilter.joins.coffee?.type, "fixed");
  const coffee = portafilter.uses.coffee?.part;
  assert.ok(coffee && typeof coffee === "object" && "type" in coffee && coffee.type === "assembly");
  const course = coffee.uses.outlet?.course;
  assert.equal(course?.count, 2);
  assert.ok(course?.shape && course.shape.type === "line" && course.shape.along === "x" && course.shape.align === "center");
});
