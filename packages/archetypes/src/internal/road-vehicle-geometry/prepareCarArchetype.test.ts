import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { prepareArchetypeReader } from "../model-assembly/prepareArchetypeReader";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import { prepareCarSnapshot } from "./prepareCarSnapshot";
import { readCarOutput } from "./readCarOutput";

test("a selected pose shares contact admission and never demands the part inventory or mass", (): void => {
  const reader = Car.prepare();
  for (const kind of Car.KINDS) {
    const input: Car.IParams = { kind };
    const snapshot = requireArchetypeFixture(prepareCarSnapshot(input, 42));
    const view = reader.edit(input, 42);
    const direct = requireArchetypeFixture(Car.create(input, 42));
    const project = AutoMovieArchetype.projection(direct);
    assert.ok(project);
    for (const state of [{ wheel: NaN }, { driverDoor: NaN }, { frontLeftSpin: NaN }]) {
      const invalid = direct.articulate(state);
      assert.ok(!invalid.success);
      assert.equal(invalid.value, direct);
      const refused = project(AutoMovieArchetypeArticulation.travels(state));
      assert.ok(!refused.success);
      assert.equal(refused.value, null);
      assert.deepEqual(refused.errors, invalid.errors);
      assert.deepEqual(view.read({ type: "projection", state }), refused);
    }
    for (const state of [
      { driverDoor: 20, wheel: 25 }, { wheel: 10, frontLeftWheel: 3 },
      { cargoLeftDoor: 45, cargoRightDoor: 45 }, { tailgate: 90 }, { tailgate: 91 },
    ] as const) {
      const expected = project(AutoMovieArchetypeArticulation.travels(state));
      const selected = view.read({ type: "projection", state });
      if (!expected.success) {
        assert.deepEqual(selected, expected);
        continue;
      }
      assert.ok(selected.success);
      assert.deepEqual(selected.value.travels, expected.value.travels);
      for (const contact of direct.affordances) {
        assert.deepEqual(selected.value.frame(contact.id), expected.value.frame(contact.id));
        assert.deepEqual(selected.value.motion(contact), expected.value.motion(contact));
      }
    }
    const request = { type: "projection", state: { wheel: 15 } } as const;
    const projected = requireArchetypeFixture(readCarOutput(snapshot, input, request));
    assert.ok(snapshot.plan);
    assert.ok(snapshot.plan.slots.has("articulation"));
    for (const id of ["mass", "inventory", "axes", "weights", "tyreRim", "steeringRim"] as const)
      assert.equal(snapshot.plan.slots.has(id), false);
    const first = projected.frame("driverDoorHandle")!;
    first.translation.y = NaN;
    assert.deepEqual(projected.frame("driverDoorHandle"), direct.affordance("driverDoorHandle").frame);
  }
});

test("hinged door contacts and sites read only the shell and preserve direct publication order", (): void => {
  for (const kind of Car.KINDS)
    for (const drive of ["left", "right"] as const) {
      const input: Car.IParams = { kind, drive };
      const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(input, 42));
      const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(input, 42));
      const fields: ICarDraw["fields"] = {
        kind, drive, get id(): never { throw new Error("unexpected body publication"); },
      };
      const contacts: readonly Car.Affordance[] = [
        "driverDoor", "passengerDoor", "driverDoorHandle", "passengerDoorHandle",
        "rearLeftDoor", "rearRightDoor", "rearLeftDoorHandle", "rearRightDoorHandle",
      ];
      for (const id of contacts) {
        const expected: ReturnType<typeof direct.affordanceResult> = direct.affordanceResult(id);
        if (!expected.success) {
          assert.equal(kind, "van");
          assert.deepEqual(readCarOutput(snapshot, input, { type: "affordance", id }), expected);
          continue;
        }
        const contact: Car.IOutputs["affordance"] = requireArchetypeFixture(
          readCarOutput<"affordance">(snapshot, fields, { type: "affordance", id }),
        );
        assert.deepEqual(contact, expected.value);
        contact.frame.translation.z += 1;
        contact.parts?.pop();
        assert.deepEqual(readCarOutput(snapshot, fields, { type: "affordance", id }), expected);
        assert.deepEqual(readCarOutput(snapshot, fields, { type: "site", id, u: 0.25, v: 0.75 }),
          direct.siteResult(id, 0.25, 0.75));
      }
      assert.deepEqual(readCarOutput(snapshot, input, { type: "model" }), { success: true, value: direct });
    }
});

test("travel edits leave the car's mass reduction intact while geometry edits invalidate it", (): void => {
  const base: Car.ISedanParams = { kind: "sedan", model: "corolla", doorSwing: 60, recline: 20 };
  const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(base, 42));
  assert.ok(readCarOutput(snapshot, base, { type: "site", id: "driverDoorHandle" }).success);
  assert.ok(snapshot.shell);
  assert.ok(readCarOutput(snapshot, base, { type: "properties" }).success);
  assert.ok(snapshot.mass);
  const edited: Car.ISedanParams = { ...base, doorSwing: 70, recline: 0, pedalTravel: 0.05 };
  const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(edited, 42, snapshot));
  assert.equal(next.mass, snapshot.mass);
  assert.equal(next.shell, snapshot.shell);
  const model: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(edited, 42));
  const fields: ICarDraw["fields"] = {
    ...edited, get id(): never { throw new Error("unexpected body publication"); },
  };
  assert.deepEqual(readCarOutput(next, fields, { type: "properties" }), { success: true, value: model.properties });
  assert.deepEqual(readCarOutput(next, fields, { type: "affordance", id: "driverDoor" }),
    model.affordanceResult("driverDoor"));
  assert.deepEqual(readCarOutput(next, edited, { type: "model" }), { success: true, value: model });
  for (const change of [{ drive: "right" }, { steeringDiameter: 0.35 }, { model: "camry" }] as const) {
    const changed: Car.ISedanParams = { ...edited, ...change };
    const other: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(changed, 42, next));
    assert.equal(other.mass, undefined);
    assert.equal(other.shell, "model" in change ? undefined : snapshot.shell);
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(changed, 42));
    assert.deepEqual(readCarOutput(other, fields, { type: "affordance", id: "driverDoorHandle" }),
      direct.affordanceResult("driverDoorHandle"));
    assert.deepEqual(readCarOutput(other, changed, { type: "properties" }),
      { success: true, value: direct.properties });
  }
});

test("selected wheel contacts and sites match the published rest model across body layouts", (): void => {
  const reader: Car.IReader = Car.prepare();
  for (const kind of Car.KINDS)
    for (const seed of [undefined, 42]) {
      const model: Car.IOutputs["model"] = requireArchetypeFixture(Car.create({ kind }, seed));
      const view: Car.IView = reader.edit({ kind }, seed);
      assert.deepEqual(requireArchetypeFixture(view.read({ type: "model" })), model);
      assert.equal(requireArchetypeFixture(view.read({ type: "totalMass" })), model.body.mass);
      for (const id of [
        "frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin",
        "frontLeftSuspension", "frontRightSuspension", "rearLeftSuspension", "rearRightSuspension",
        "frontLeftWheel", "frontRightWheel",
      ] as const) {
        assert.deepEqual(view.read({ type: "affordance", id }), model.affordanceResult(id));
        assert.deepEqual(view.read({ type: "site", id, u: 0.2, v: 0.7 }), model.siteResult(id, 0.2, 0.7));
      }
      assert.deepEqual(view.read({ type: "affordance", id: "bed" }), model.affordanceResult("bed"));
      assert.deepEqual(view.read({ type: "site", id: "driverSeat" }), model.siteResult("driverSeat"));
    }
});

test("seeded edits retain only unchanged band samples and keep catalogue inputs authoritative", (): void => {
  const original: Car.ISedanParams = { kind: "sedan", model: "corolla", steeringDiameter: 0.35 };
  const prior: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(original, 42));
  let retained: number = 0;
  const observed: ICarSnapshot = {
    car: {
      ...prior.car,
      d: {
        ...prior.car.d,
        get height(): number { ++retained; return prior.car.d.height!; },
        get steeringDiameter(): never { throw new Error("removed override"); },
        get wheelbase(): never { throw new Error("catalogue figure"); },
        get doorSwing(): never { throw new Error("new override"); },
      },
    },
  };
  const changed: Car.ISedanParams = { kind: "sedan", model: "corolla", doorSwing: 64 };
  const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(changed, 42, observed));
  assert.equal(retained, 1);
  const direct: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(changed, 42));
  // Replayed samples and authored values must match bit for bit.
  assert.ok(Object.is(next.car.d.height, prior.car.d.height));
  assert.ok(Object.is(next.car.d.steeringDiameter, direct.car.d.steeringDiameter));
  assert.ok(Object.is(next.car.d.wheelbase, 2.7));
  assert.ok(Object.is(next.car.d.doorSwing, 64));
  assert.deepEqual(next.car.draw.provenance, direct.car.draw.provenance);
  for (const [params, seed] of [[changed, 43], [{ ...changed, model: "camry" }, 42]] as const) {
    const other: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, seed, observed));
    const clean: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, seed));
    assert.ok(Object.is(other.car.d.height, clean.car.d.height));
    assert.ok(Object.is(other.car.d.steeringDiameter, clean.car.d.steeringDiameter));
  }
  assert.equal(retained, 1);
  const invalid: Car.ISedanParams = { ...changed, wheelbase: 2.7, height: -1 };
  const refusal: ReturnType<typeof prepareCarSnapshot> = prepareCarSnapshot(invalid, 42, observed);
  assert.ok(!refusal.success);
  assert.deepEqual(refusal, prepareCarSnapshot(invalid, 42));
  assert.equal(retained, 1);
});

test("a tyre edit moves the axis without rebuilding steering rows or publishing a body", (): void => {
  const van: Car.IVanParams = { kind: "van", model: "transitL1", tyre: "r16c" };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(van, 31));
  const fields: Car.IVanParams = { ...van, get id(): never { throw new Error("body publication"); } };
  const spin: Car.IOutputs["affordance"] = requireArchetypeFixture(readCarOutput<"affordance">(first, fields, {
    type: "affordance", id: "frontLeftSpin",
  }));
  assert.equal(first.rows, undefined);
  const centres: ICarSnapshot["centres"] = first.centres;
  assert.ok(centres);
  const before: Car.IOutputs["affordance"] = requireArchetypeFixture(readCarOutput<"affordance">(first, fields, {
    type: "affordance", id: "frontLeftWheel",
  }));
  assert.equal(first.centres, centres);
  assert.ok(before.follows?.type === "table");
  const expected: typeof before.follows = structuredClone(before.follows);
  before.follows.table[0]!.follower = 42;
  const changed: Car.IVanParams = { ...van, tyre: "r17c" };
  const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(changed, 31, first));
  assert.equal(next.centres, undefined);
  assert.ok(next.rows && next.rows === first.rows);
  const saved: ICarSnapshot["rows"] = next.rows;
  const after: Car.IOutputs["affordance"] = requireArchetypeFixture(readCarOutput<"affordance">(next, fields, {
    type: "affordance", id: "frontLeftWheel",
  }));
  assert.notEqual(after.frame.translation.y, spin.frame.translation.y);
  assert.equal(next.rows, saved);
  assert.deepEqual(after.follows, expected);
  assert.ok(!readCarOutput(next, fields, { type: "site", id: "frontRightWheel", u: 2, v: -1 }).success);
  assert.equal(next.rows, saved);
  assert.throws(() => readCarOutput(next, fields, { type: "model" }), /body publication/);
  for (const input of [van, changed]) {
    const model: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(input, 31));
    const view: Car.IView = Car.prepare().edit(input, 31);
    const front: Car.IOutputs["centerOfMass"] = requireArchetypeFixture(view.read({ type: "site", id: "frontLeftSpin" })).translation;
    const rear: Car.IOutputs["centerOfMass"] = requireArchetypeFixture(view.read({ type: "site", id: "rearLeftSpin" })).translation;
    const right: Car.IOutputs["centerOfMass"] = requireArchetypeFixture(view.read({ type: "site", id: "frontRightSpin" })).translation;
    assert.ok(nclose(front.x + right.x, 0, 1e-12));
    assert.ok(nclose(front.z - rear.z, model.dimensions.wheelbase!, 1e-12));
    assert.ok(nclose(front.y * 2, model.dimensions.wheelDiameter!, 1e-12));
    for (const id of ["frontLeftWheel", "frontRightWheel", "rearLeftSpin", "rearRightSpin"] as const)
      assert.deepEqual(view.read({ type: "affordance", id }), model.affordanceResult(id));
  }
});

test("a whole model emits its wheels from the layout already demanded by selective reads", (): void => {
  const sedan: Car.ISedanParams = { kind: "sedan", model: "corolla", drive: "right" };
  const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(sedan, 42));
  const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(sedan, 42));
  requireArchetypeFixture(readCarOutput<"affordance">(snapshot, sedan, { type: "affordance", id: "frontRightWheel" }));
  const centres: ICarSnapshot["centres"] = snapshot.centres;
  const rows: ICarSnapshot["rows"] = snapshot.rows;
  assert.deepEqual(Object.keys(centres ?? {}), ["front-right"]);
  assert.deepEqual(Object.keys(rows ?? {}), ["front-right"]);
  const saved: unknown = structuredClone({ centres, rows });
  const model: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(snapshot, sedan, { type: "model" }));
  assert.deepEqual(model, direct);
  assert.equal(snapshot.centres?.["front-right"], centres?.["front-right"]);
  assert.equal(snapshot.rows?.["front-right"], rows?.["front-right"]);
  assert.deepEqual(Object.keys(snapshot.centres ?? {}), ["front-right", "front-left", "rear-left", "rear-right"]);
  assert.deepEqual({ centres, rows }, saved);
  const wheel: ReturnType<typeof model.affordance> = model.affordance("frontRightWheel");
  assert.ok(wheel.follows?.type === "table");
  wheel.follows.table[0]!.follower = 42;
  wheel.frame.translation.x = 42;
  model.affordance("frontLeftSpin").frame.translation.y = 42;
  assert.deepEqual({ centres, rows }, saved);
  assert.deepEqual(readCarOutput(snapshot, sedan, { type: "affordance", id: "frontRightWheel" }), direct.affordanceResult("frontRightWheel"));
  assert.deepEqual(readCarOutput(snapshot, sedan, { type: "site", id: "frontLeftSpin" }), direct.siteResult("frontLeftSpin"));
});

test("declined and older car views cannot replace the most recent successful edit", (): void => {
  let placements: number = 0;
  const reader: Car.IReader = prepareArchetypeReader<
    Car.IParams, ICarDraw["fields"], ICarSnapshot, Car.Affordance, Car.Dimension
  >(
    (input) => ({ ...input }),
    prepareCarSnapshot,
    <K extends keyof Car.IOutputs>(
      candidate: ICarSnapshot,
      fields: ICarDraw["fields"],
      request: Car.IRequest<K>,
    ): ReturnType<typeof readCarOutput<K>> => {
      const before: ICarSnapshot["centres"] = candidate.centres;
      const output: ReturnType<typeof readCarOutput<K>> = readCarOutput(candidate, fields, request);
      if (candidate.centres !== before) ++placements;
      return output;
    },
  );
  const car: Car.ISedanParams = { kind: "sedan", model: "corolla" };
  const invalid: Car.ISedanParams = { ...car, length: 5, wheelbase: 3, steeringRatio: -1 };
  const expected: ReturnType<typeof Car.create> = Car.create(invalid, 42);
  assert.ok(!expected.success && expected.errors.length > 1);
  const early: Car.IView = reader.edit(car, 42);
  const latest: Car.IView = reader.edit({ ...car, model: "camry" }, 42);
  const expectedCar: Car.IOutputs["model"] = requireArchetypeFixture(Car.create({ ...car, model: "camry" }, 42));
  assert.ok(latest.read({ type: "affordance", id: "rearRightSpin" }).success);
  assert.ok(early.read({ type: "affordance", id: "frontLeftSpin" }).success);
  assert.deepEqual(reader.edit(invalid, 42).read({ type: "totalMass" }), expected);
  assert.deepEqual(reader.edit({ ...car, model: "camry", id: "second" }, 42)
    .read({ type: "affordance", id: "rearRightSpin" }), expectedCar.affordanceResult("rearRightSpin"));
  assert.equal(placements, 2);
  assert.ok(reader.edit(car, 42).read({ type: "affordance", id: "rearRightSpin" }).success);
  assert.equal(placements, 3);
});

test("independent car publications retain their own geometry, colours and suspension", (): void => {
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla", drive: "right" };
  const expected: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
  const reader: Car.IReader = Car.prepare();
  const view: Car.IView = reader.edit(params, 42);
  const current: Car.IOutputs["model"] = requireArchetypeFixture(view.read({ type: "model" }));
  const sibling: Car.IOutputs["model"] = requireArchetypeFixture(Car.prepare().edit(params, 42).read({ type: "model" }));
  assert.notEqual(current.provenance.bands.steeringDiameter, sibling.provenance.bands.steeringDiameter);
  current.provenance.bands.steeringDiameter!.minimum = -1;
  assert.ok(Object.is(sibling.provenance.bands.steeringDiameter!.minimum, 0.35));
  current.parts[0]!.transform!.translation.y += 1;
  current.materials[0]!.baseColor.r = 0.73;
  current.affordance("frontLeftSpin").parts!.pop();
  const refusal: Car.ISedanParams = { ...params, wheelbase: -1, height: -1 };
  assert.deepEqual(reader.edit(refusal, 42).read({ type: "model" }), Car.create(refusal, 42));
  for (const car of [
    sibling,
    requireArchetypeFixture(view.read({ type: "model" })),
    requireArchetypeFixture(reader.edit(params, 42).read({ type: "model" })),
  ]) {
    assert.deepEqual(car, expected);
    for (const wheel of [30, -30]) {
      const pose: Partial<Record<Car.Affordance, number>> = { wheel, frontLeftSuspension: 0.01, frontRightSpin: 45 };
      const actual: Car.IOutputs["model"] = requireArchetypeFixture(car.articulate(pose));
      const direct: Car.IOutputs["model"] = requireArchetypeFixture(expected.articulate(pose));
      assert.deepEqual(actual.parts, direct.parts);
      assert.deepEqual(actual.affordances, direct.affordances);
    }
  }
});

test("one private reduction serves the tensor, centre and part masses without retaining a model", (): void => {
  const van: Car.IVanParams = { kind: "van", model: "transitL1", tyre: "r16c" };
  const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(van, 42));
  const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(van, 42));
  let publications: number = 0;
  const fields: Car.IVanParams = { ...van, get id(): undefined { ++publications; return undefined; } };
  function read(): Car.IOutputs["properties"] {
    return requireArchetypeFixture(readCarOutput<"properties">(
      snapshot, fields, { type: "properties" },
    ));
  }
  const tensor: Car.IOutputs["properties"] = read();
  assert.equal(publications, 0);
  assert.equal(snapshot.rows, undefined);
  assert.deepEqual(tensor, direct.properties);
  tensor.inertia.xx = -1;
  tensor.centerOfMass.x = -1;
  const centre: Car.IOutputs["centerOfMass"] = requireArchetypeFixture(readCarOutput<"centerOfMass">(
    snapshot, fields, { type: "centerOfMass" },
  ));
  assert.deepEqual(centre, direct.properties.centerOfMass);
  centre.z = -1;
  let sum: number = 0;
  for (const { id } of direct.parts) {
    const mass: number = requireArchetypeFixture(readCarOutput<"partMass">(
      snapshot, fields, { type: "partMass", part: id },
    ));
    assert.equal(mass, direct.masses[id]);
    sum += mass;
  }
  assert.ok(nclose(sum, direct.body.mass, 1e-9));
  assert.deepEqual(read(), direct.properties);
  assert.equal(publications, 0);
  assert.ok(snapshot.mass);
  assert.deepEqual(Object.keys(snapshot.mass).sort((a: string, b: string): number => a.localeCompare(b)), ["masses", "properties"]);
  const repeat: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot({ ...van, id: "alias" }, 42, snapshot));
  assert.equal(repeat.mass, snapshot.mass);
  const changed: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot({ ...van, tyre: "r17c" }, 42, repeat));
  assert.equal(changed.mass, undefined);
  assert.deepEqual(requireArchetypeFixture(readCarOutput<"properties">(
    changed, fields, { type: "properties" },
  )), requireArchetypeFixture(Car.create({ ...van, tyre: "r17c" }, 42)).properties);
  assert.equal(publications, 0);
  assert.equal(changed.rows, undefined);
});
