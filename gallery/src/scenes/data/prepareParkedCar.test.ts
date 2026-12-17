import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { prepareParkedCar } from "./prepareParkedCar";

type Car = Parameters<typeof AutoMovieArchetypeCar.vehicle>[0];

test("loading marks agree from a parameter view and a fully published parked model", (): void => {
  for (const [kind, x, state, ids] of [
    ["van", -1.5, { cargoLeftDoor: 45, cargoRightDoor: 45 }, ["cargoLeftDoorHandle", "cargoRightDoorHandle"]],
    ["pickup", 1.5, { tailgate: 90 }, ["tailgate", "tailgateGrip"]],
  ] as const) {
    const view = AutoMovieArchetypeCar.prepare().edit({ kind });
    const car = ArchetypeRegistry.requireValue(AutoMovieArchetypeCar.create({ kind }));
    for (const travels of [undefined, state]) {
      const direct = prepareParkedCar(car, x, travels);
      const selected = prepareParkedCar(view, x, travels);
      for (const id of ids) assert.deepEqual(selected(id), direct(id));
    }
    const invalid = { tailgate: 91 };
    const refused = car.articulate(invalid);
    assert.ok(!refused.success);
    assert.throws(() => prepareParkedCar(view, x, invalid), {
      message: refused.errors.map(ArchetypeRegistry.describeError).join("\n"),
    });
  }
});

test("the van shares one admission across both rear handles without publishing any parts", (): void => {
  const van: Car = ArchetypeRegistry.requireValue(AutoMovieArchetypeCar.create({ kind: "van" }));
  let labels: number = 0;
  const parts: IAutoMovieModelPart[] = van.parts.map(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => ({
      ...part,
      get name(): string | null {
        ++labels;
        return part.name;
      },
    }),
  );
  const car: Car = van.reposed(parts);
  labels = 0;
  const whole: Car = ArchetypeRegistry.requireValue(car.articulate({
    cargoLeftDoor: 45, cargoRightDoor: 45,
  }));
  assert.ok(labels >= parts.length);
  labels = 0;
  let admissions: number = 0;
  const read: ReturnType<typeof prepareParkedCar> = prepareParkedCar(car, -1.5, {
    get cargoLeftDoor(): number {
      ++admissions;
      return 45;
    },
    cargoRightDoor: 45,
  });
  for (const [handle, hinge] of [
    ["cargoLeftDoorHandle", "cargoLeftDoor"],
    ["cargoRightDoorHandle", "cargoRightDoor"],
  ] as const) {
    const closed: IAutoMovieVector3 = car.affordance(handle).frame.translation;
    const axis: IAutoMovieVector3 = car.affordance(hinge).frame.translation;
    const direct: IAutoMovieVector3 = whole.affordance(handle).frame.translation;
    const at: IAutoMovieVector3 = read(handle);
    // Exact frame projection and the same world translation, including signed zero.
    assert.ok(Object.is(at.x, -1.5 + direct.x));
    assert.ok(Object.is(at.y, direct.y));
    assert.ok(Object.is(at.z, direct.z));
    // Each vertical hinge preserves height. The chord of a 45 degree arc
    // has length 2 r sin(pi/8). Allow binary64 rotation roundoff in metres.
    const radius: number = Math.hypot(closed.x - axis.x, closed.z - axis.z);
    const chord: number = Math.hypot(at.x + 1.5 - closed.x, at.z - closed.z);
    assert.ok(Math.abs(at.y - closed.y) < 1e-12);
    assert.ok(Math.abs(chord - 2 * radius * Math.sin(Math.PI / 8)) < 1e-12);
    at.y = NaN;
    assert.ok(Object.is(read(handle).y, direct.y));
  }
  assert.equal(admissions, 1);
  assert.equal(labels, 0);
});

test("a pickup lowers the grip about its horizontal hinge and preserves travel failures", (): void => {
  const car: Car = ArchetypeRegistry.requireValue(AutoMovieArchetypeCar.create({ kind: "pickup" }));
  const angle: number = car.affordance("tailgate").travel!;
  const closed: ReturnType<typeof prepareParkedCar> = prepareParkedCar(car, 1.5);
  const hinge: IAutoMovieVector3 = closed("tailgate");
  const start: IAutoMovieVector3 = closed("tailgateGrip");
  const open: ReturnType<typeof prepareParkedCar> = prepareParkedCar(car, 1.5, { tailgate: angle });
  const end: IAutoMovieVector3 = open("tailgateGrip");
  // At a quarter turn the vertical offset becomes rearward. Allow less
  // than a picometre for the two transformed positions in world metres.
  assert.equal(angle, 90);
  assert.ok(Math.abs(end.z - hinge.z + start.y - hinge.y) < 1e-12);
  assert.ok(Math.abs(end.y - hinge.y - (start.z - hinge.z)) < 1e-12);
  assert.ok(Math.abs(end.x - start.x) < 1e-12);
  const missing: ReturnType<Car["affordanceResult"]> = car.affordanceResult("cargoLeftDoorHandle");
  assert.ok(!missing.success);
  assert.throws((): IAutoMovieVector3 => open("cargoLeftDoorHandle"), {
    reason: missing.errors[0]!.reason, axis: missing.errors[0]!.axis,
  });
  const invalid: Record<"tailgate", number> = { tailgate: angle + 1 };
  const refused: ReturnType<Car["articulate"]> = car.articulate(invalid);
  assert.ok(!refused.success);
  assert.throws((): ReturnType<typeof prepareParkedCar> => prepareParkedCar(car, 1.5, invalid), {
    message: refused.errors.map(ArchetypeRegistry.describeError).join("\n"),
  });
});
