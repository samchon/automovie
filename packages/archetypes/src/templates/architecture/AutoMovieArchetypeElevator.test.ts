import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeElevator } from "./AutoMovieArchetypeElevator";

test("Elevator car and landing doors with interior and call contacts composes a reusable assembly with public capabilities", () => {
  const assembly = AutoMovieArchetypeElevator.part();
  assert.equal(assembly.type, "assembly");
  assert.ok(assembly.uses[assembly.base], "base use exists");
  for (const port of ["base", "entrance", "inside", "call"] as const) assert.ok(assembly.ports?.[port], "missing port " + port);
  for (const site of ["entrance", "inside", "call"] as const) assert.ok(assembly.sites?.[site], "missing site " + site);
  assert.equal(assembly.ports?.rearEntrance, undefined);
  assert.equal(assembly.sites?.rearEntrance, undefined);
  const rear = AutoMovieArchetypeElevator.part({ rear: true });
  for (const port of ["base", "entrance", "inside", "call", "rearEntrance"] as const) assert.ok(rear.ports?.[port], "missing rear port " + port);
  for (const site of ["entrance", "inside", "call", "rearEntrance"] as const) assert.ok(rear.sites?.[site], "missing rear site " + site);
  for (const control of [] as const) assert.ok(assembly.controls?.[control], "missing control " + control);
});

test("Elevator car and landing doors with interior and call contacts preserves symbolic measures, faulty values and mirrored uses", () => {
  const symbolic = AutoMovieArchetypeElevator.part({ width: { dimension: "width" } });
  assert.ok(JSON.stringify(symbolic).includes('"dimension":"width"'), "symbolic measure reaches declaration");
  const faulty = AutoMovieArchetypeElevator.part({ width: -1 });
  assert.ok(JSON.stringify(faulty).includes("-1"), "invalid authored value is not repaired");
  const mirrored = AutoMovieArchetypePart.use(AutoMovieArchetypeElevator.part(), { mirror: "x" });
  assert.equal(mirrored.mirror, "x");
});

test("Elevator lift returns car, paired front and mirrored rear landing doors, and call plate", () => {
  const lift = AutoMovieArchetypeElevator.lift();
  assert.equal(lift.car.type, "assembly");
  assert.equal(lift.entrances.front.site, "entrance");
  assert.deepEqual(lift.entrances.front.joints, ["rightDoor", "leftDoor"]);
  assert.equal(lift.entrances.front.doors.type, "model");
  assert.equal(lift.entrances.front.doors.aperture, "entrance");
  assert.deepEqual(lift.entrances.front.doors.joints, ["rightDoor", "leftDoor"]);
  assert.ok("part" in lift.entrances.front.doors.model && lift.entrances.front.doors.model.part !== lift.car);
  assert.equal(lift.entrances.rear, undefined);
  assert.equal(lift.call.site, "call");
  assert.deepEqual(lift.call.y, { dimension: "callHeight" });
  const rear = AutoMovieArchetypeElevator.lift({ rear: true });
  assert.equal(rear.entrances.rear?.site, "rearEntrance");
  assert.deepEqual(rear.entrances.rear?.joints, ["rearRightDoor", "rearLeftDoor"]);
  assert.deepEqual(rear.entrances.rear?.doors.joints, ["leftDoor", "rightDoor"]);
  assert.ok(rear.car.controls?.rearLeftDoor && rear.car.controls?.rearRightDoor);

  const leftOpening = AutoMovieArchetypeElevator.lift({
    rear: true,
    leaves: [{ width: 0.5, to: "left" }, { width: 0.5, to: "left" }],
  });
  assert.deepEqual(leftOpening.entrances.front.joints, ["leftDoor2", "leftDoor"]);
  assert.deepEqual(leftOpening.entrances.front.doors.joints, ["leftDoor2", "leftDoor"]);
  assert.deepEqual(leftOpening.entrances.rear?.joints, ["rearLeftDoor2", "rearLeftDoor"]);
  assert.deepEqual(leftOpening.entrances.rear?.doors.joints, ["rightDoor2", "rightDoor"]);
  assert.ok(leftOpening.car.uses["leftDoor2-leaf"] && leftOpening.car.uses["leftDoor-leaf"]);
  assert.ok(leftOpening.car.uses["rearLeftDoor2-leaf"] && leftOpening.car.uses["rearLeftDoor-leaf"]);

  const faulty = AutoMovieArchetypeElevator.lift({ width: -1 });
  assert.ok(JSON.stringify(faulty.car).includes("-1"), "invalid width is not repaired");
});

test("Elevator panel declares floor button group and clearance constraints", () => {
  const paneled = AutoMovieArchetypeElevator.part({
    panel: { floors: 5, lowest: 0.9, pitch: 0.06, button: 0.035, travel: 0.003 },
  });
  assert.equal(paneled.groups?.length, 1);
  assert.equal(paneled.groups?.[0]?.count.value, 5);
  assert.ok(paneled.draw?.constraints && paneled.draw.constraints.length >= 3);
});
test("draws an omitted door from the published band while keeping an explicit 1.0 m door", () => {
  const stock = AutoMovieArchetypeElevator.part();
  const doorBand = stock.draw?.bands?.door;
  assert.ok(doorBand && "minimum" in doorBand && "maximum" in doorBand, "missing door band");
  assert.equal(doorBand.minimum, 1.049);
  assert.equal(doorBand.maximum, 1.065);
  assert.equal(stock.draw?.fixed?.door, undefined);
  const explicit = AutoMovieArchetypeElevator.part({ door: 1.0 });
  assert.equal(explicit.draw?.fixed?.door, 1.0);
  const lifted = AutoMovieArchetypeElevator.lift();
  assert.ok(lifted.car.draw?.bands?.door, "lift car lost the door band");
  assert.equal(lifted.car.draw?.fixed?.door, undefined);
});
