import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import { createDoorArchetype } from "./createDoorArchetype";
import { readDoorHingeResistance } from "./readDoorHingeResistance";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("a moving part needs its own mass even when its ID names an inherited property", (): void => {
  const door = requireArchetypeFixture(createDoorArchetype({ mass: 25 }));
  const leaf = door.parts.find((part) => part.id === "leaf")!;
  door.parts.push({ ...leaf, id: "constructor" });
  door.affordance("hinge").parts!.push("constructor");
  const result = readDoorHingeResistance(door);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.axis, "mass");
});

test("refuses a sliding door, which has no hinge to turn about", (): void => {
  const sliding = requireArchetypeFixture(createDoorArchetype({ kind: "sliding", latchBackset: "2-3/4in" }, 31));
  const resistance = readDoorHingeResistance(sliding);
  assert(!resistance.success);
  assert.equal(resistance.value, null);
  assert.deepEqual(resistance.errors.map(({ kind, path }) => ({ kind, path })), [
    { kind: "affordance", path: "$input.door.hinge" },
  ]);
});

// The hinge carries the leaf and its hardware at their allocated masses: a uniform leaf's edge-axis
// inertia bounds the carried assembly from below, and the inertia with the stationary frame added bounds it from above.
test("reads inertia without the frame and keeps opening resistance independent of mass", (): void => {
  const light = requireArchetypeFixture(createDoorArchetype({ mass: 25 }));
  const heavy = requireArchetypeFixture(createDoorArchetype({ mass: 45 }));
  const a = requireArchetypeFixture(readDoorHingeResistance(light));
  const b = requireArchetypeFixture(readDoorHingeResistance(heavy));
  const { width, thickness } = heavy.dimensions;
  const leafOnly = heavy.masses["leaf"]! * (width! ** 2 + thickness! ** 2) / 3;
  const withFrame: number = requireArchetypeFixture(heavy.moment(heavy.affordance("hinge").frame.translation, { x: 0, y: 1, z: 0 }));
  assert(b.inertia > leafOnly && b.inertia < withFrame);
  assert(Math.abs(b.inertia / a.inertia - 45 / 25) < 1e-12);
  const pin: IAutoMovieVector3 = heavy.affordance("hinge").frame.translation;
  const pull: IAutoMovieVector3 = heavy.affordance("pull").frame.translation;
  const arm: number = Math.hypot(pull.x - pin.x, pull.z - pin.z);
  assert(Math.abs(b.frictionTorque - heavy.dimensions.force! * arm) < 1e-12);
  assert(b.frictionTorque > 0);
  assert.equal(b.frictionTorque, a.frictionTorque);
});
