import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieModelPart, IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import type { IArchetypeRoundHull } from "../path-clearance/IArchetypeRoundHull";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { ICarSnapshot } from "./ICarSnapshot";
import type { ICarPlanParts } from "./ICarPlanParts";
import { prepareCarSnapshot } from "./prepareCarSnapshot";
import { prepareCarPlan } from "./prepareCarPlan";
import { readCarOutput } from "./readCarOutput";

test("sedan rim preparation is lazy, dimension-bound and private to each publication", (): void => {
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla", wheelDiameter: 0.62 };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
  const car: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(first, params, { type: "model" }));
  assert.ok(first.plan);
  const tyre: IArchetypeCylinderRim = first.plan.read("tyreRim");
  const steering: IArchetypeCylinderRim = first.plan.read("steeringRim");
  assert.equal(tyre.prepared, undefined);
  assert.equal(steering.prepared, undefined);
  const part: IAutoMovieModelPart = car.parts.find((value) => value.id === "wheel-front-left")!;
  assert.ok(part.geometry.type === "primitive" && part.geometry.shape.type === "cylinder");
  const replaced: Car.IOutputs["model"] = car.reposed(car.parts.map((candidate): IAutoMovieModelPart => candidate !== part ? candidate : {
    ...candidate,
    geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.25, height: 0.125 } },
  }));
  const replacement: IAutoMoviePhysicalShape | undefined = replaced.shapes().find((shape) => shape.id === part.id);
  assert.ok(replacement?.kind === "hull");
  assert.equal(replacement.points[0]!.x, 0.25);
  const initial: IAutoMoviePhysicalShape | undefined = car.shapes().find((shape) => shape.id === part.id);
  assert.ok(initial?.kind === "hull" && initial.hull !== undefined);
  assert.equal(initial.points[0]!.x, 0.31);
  const saved: IArchetypeRoundHull | undefined = first.plan.read("tyreRim").prepared;
  assert.ok(saved && first.plan.read("steeringRim").prepared);
  assert.notEqual(initial.hull, saved.hull);
  initial.hull.faces[0]!.loop[0]!.x = 10;
  initial.hull.flat!.planes.fill(17);
  initial.points[0]!.x = 12;
  for (const wheelDiameter of [0.62, 0.63]) {
    const edit: Car.ISedanParams = { ...params, wheelDiameter, doorSwing: 60 };
    const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(edit, 42, first));
    const model: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(next, edit, { type: "model" }));
    assert.ok(next.plan);
    assert.equal(next.plan.read("steeringRim"), steering);
    assert.equal(next.plan.read("tyreRim") === tyre, wheelDiameter === 0.62);
    assert.deepEqual(model.shapes(), requireArchetypeFixture(Car.create(edit, 42)).shapes());
    assert.equal(first.plan.read("tyreRim").prepared, saved);
  }
});

test("a missing sedan contact reports alternatives without reading wheel positions or laws", (): void => {
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla", recline: 0 };
  const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
  const model: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
  for (const id of ["driverSeatBack", "cargo", "bed"] as const)
    assert.deepEqual(readCarOutput(snapshot, params, { type: "affordance", id }), model.affordanceResult(id));
  assert.equal(snapshot.centres, undefined);
  assert.equal(snapshot.rows, undefined);
  assert.equal(snapshot.mass, undefined);
});

test("sedan contacts and mass reads never access the publication id", (): void => {
  for (const drive of ["left", "right"] as const) {
    const params: Car.ISedanParams = { kind: "sedan", model: "corolla", drive };
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
    const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
    const fields: Car.ISedanParams = { ...params, get id(): never { throw new Error("publication"); } };
    for (const { id } of direct.affordances.slice().reverse()) {
      assert.deepEqual(readCarOutput(snapshot, fields, { type: "site", id, u: 0.2, v: 0.75 }),
        direct.siteResult(id, 0.2, 0.75));
      assert.deepEqual(readCarOutput(snapshot, fields, { type: "affordance", id }), direct.affordanceResult(id));
    }
    assert.equal(snapshot.mass, undefined);
    assert.deepEqual(readCarOutput(snapshot, fields, { type: "affordance", id: "cargo" }), direct.affordanceResult("cargo"));
    assert.deepEqual(readCarOutput(snapshot, fields, { type: "properties" }), { success: true, value: direct.properties });
    assert.deepEqual(readCarOutput(snapshot, fields, { type: "centerOfMass" }), { success: true, value: direct.properties.centerOfMass });
    for (const { id } of direct.parts)
      assert.deepEqual(readCarOutput(snapshot, fields, { type: "partMass", part: id }), { success: true, value: direct.masses[id] });
  }
});

test("a missing part preserves ordered alternatives before and after mass publication", (): void => {
  for (const kind of Car.KINDS) {
    const params: Car.IParams = { kind };
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
    const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
    const values: string[] = direct.parts.map(({ id }) => id);
    const request: Car.IRequest<"partMass"> = { type: "partMass", part: "__proto__" };
    const expected: Extract<ReturnType<typeof readCarOutput<"partMass">>, { success: false }> = {
      success: false, value: null,
      errors: [{
        domain: "archetype", severity: "error", archetype: "car", kind: "parameter",
        axis: "part", path: "$input.part", value: request.part,
        reason: "the chosen part does not name a supported variant",
        fix: "select one of the documented part values",
        feasible: { kind: "alternatives", values }, expected: values.join(", "),
      }],
    };
    assert.deepEqual(readCarOutput(snapshot, params, request), expected);
    assert.equal(snapshot.mass, undefined);
    assert.ok(snapshot.plan);
    assert.equal(snapshot.plan.slots.has("weights"), false);
    assert.equal(snapshot.plan.slots.has("normalization"), false);
    assert.equal(snapshot.plan.slots.has("centre"), false);
    assert.deepEqual(readCarOutput(snapshot, params, { type: "properties" }),
      { success: true, value: direct.properties });
    assert.deepEqual(readCarOutput(snapshot, params, request), expected);
  }
});

test("each body keeps unrequested contacts separate across skipped and rejected edits", (): void => {
  const reader: Car.IReader = Car.prepare();
  for (const kind of Car.KINDS) {
    const base: Car.IParams = { kind, drive: "left" };
    const earlier: Car.IView = reader.edit(base, 42);
    const expected: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(base, 42));
    assert.deepEqual(earlier.read({ type: "model" }), { success: true, value: expected });
    const next: Car.IParams = { kind, drive: "right", steeringAngle: 20 };
    const current: Car.IView = reader.edit(next, 42);
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(next, 42));
    assert.deepEqual(current.read({ type: "centerOfMass" }),
      { success: true, value: direct.properties.centerOfMass });
    assert.equal(current.read({ type: "partMass", part: "constructor" }).success, false);
    const invalid: Car.IParams = { ...next, mass: -1 };
    assert.deepEqual(reader.edit(invalid, 42).read({ type: "totalMass" }), Car.create(invalid, 42));
    const later: Car.IView = reader.edit(next, 42);
    for (const { id } of direct.affordances.slice().reverse())
      assert.deepEqual(later.read({ type: "affordance", id }), direct.affordanceResult(id));
    const result: Car.IOutputs["model"] = requireArchetypeFixture(later.read({ type: "model" }));
    assert.deepEqual(result, direct);
    assert.deepEqual(result.shapes(), direct.shapes());
    const pose: Partial<Record<Car.Affordance, number>> = { wheel: 30, frontLeftSuspension: 0.01 };
    assert.deepEqual(result.articulate(pose), direct.articulate(pose));
    assert.deepEqual(earlier.read({ type: "model" }), { success: true, value: expected });
  }
});

test("a cold centre skips allocation and a cold part skips the first moment", (): void => {
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla" };
  const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
  const centre: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
  assert.deepEqual(readCarOutput(centre, params, { type: "centerOfMass" }),
    { success: true, value: direct.properties.centerOfMass });
  assert.ok(centre.plan);
  assert.ok(centre.plan.slots.has("centre"));
  assert.equal(centre.plan.slots.has("normalization"), false);
  assert.equal(centre.plan.slots.has("mass"), false);
  const part: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
  assert.deepEqual(readCarOutput(part, params, { type: "partMass", part: "floor" }),
    { success: true, value: direct.masses.floor });
  assert.ok(part.plan);
  assert.ok(part.plan.slots.has("normalization"));
  assert.equal(part.plan.slots.has("centre"), false);
  assert.equal(part.plan.slots.has("mass"), false);
});

test("selected sedan masses and centres skip tensor terms until full publication", (): void => {
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla" };
  const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
  const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
  const inventory: ICarPlanParts = prepareCarPlan(snapshot, "mass").read("inventory");
  let reads: number = 0;
  for (const solid of inventory.solids) {
    const unit: typeof solid.unit = solid.unit;
    Object.defineProperty(solid, "unit", { get() { ++reads; return unit; } });
  }
  for (const { id } of direct.parts.slice().reverse())
    assert.deepEqual(readCarOutput(snapshot, params, { type: "partMass", part: id }),
      { success: true, value: direct.masses[id] });
  assert.equal(reads, 0);
  assert.deepEqual(readCarOutput(snapshot, params, { type: "centerOfMass" }),
    { success: true, value: direct.properties.centerOfMass });
  assert.equal(reads, 0);
  assert.ok(inventory.solids.every((solid) => solid.axes === undefined));
  const edit: Car.ISedanParams = { ...params, mass: 1300 };
  const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(edit, 42, snapshot));
  assert.deepEqual(readCarOutput(next, edit, { type: "model" }), Car.create(edit, 42));
  assert.ok(reads > 0);
  const floor: number = direct.parts.findIndex(({ id }) => id === "floor");
  const wheel: number = direct.parts.findIndex(({ id }) => id === "wheel-front-left");
  assert.ok(inventory.solids[wheel]!.axes);
  assert.notEqual(inventory.solids[wheel]!.axes, inventory.solids[floor]!.axes);
  const frames: ICarPlanParts["solids"][number]["axes"][] = inventory.solids.map((solid) => solid.axes);
  const heavier: Car.ISedanParams = { ...params, mass: 1400 };
  const again: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(heavier, 42, next));
  assert.deepEqual(readCarOutput(again, heavier, { type: "properties" }),
    { success: true, value: requireArchetypeFixture(Car.create(heavier, 42)).properties });
  for (const [index, solid] of inventory.solids.entries()) assert.equal(solid.axes, frames[index]);
  const after: number = reads;
  assert.deepEqual(readCarOutput(next, edit, { type: "properties" }),
    { success: true, value: requireArchetypeFixture(Car.create(edit, 42)).properties });
  assert.equal(reads, after);
});

test("a wheel edit reduces the unchanged bonnet without reading its local inertia again", (): void => {
  const base: Car.ISedanParams = { kind: "sedan", model: "corolla", wheelDiameter: 0.62 };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(base, 42));
  requireArchetypeFixture(readCarOutput(first, base, { type: "properties" }));
  assert.ok(first.plan);
  const front: ICarPlanParts = first.plan.read("front");
  const cell: AutoMovieArchetypeConvexCell.ICell = front.cells.get("bonnet")!;
  let reads: number = 0;
  front.cells.set("bonnet", {
    ...cell,
    get volume(): number {
      ++reads;
      return cell.volume;
    },
  });
  const edit: Car.ISedanParams = { ...base, wheelDiameter: 0.63 };
  const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(edit, 42, first));
  const expected: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(edit, 42));
  assert.deepEqual(readCarOutput(next, edit, { type: "properties" }), { success: true, value: expected.properties });
  assert.equal(reads, 0);
  assert.ok(next.plan);
  const retained: ICarPlanParts = next.plan.read("front");
  const wheels: ICarPlanParts = next.plan.read("wheels");
  assert.equal(retained, front);
  assert.equal(retained.solids, front.solids);
  assert.notEqual(wheels.solids, first.plan.read("wheels").solids);
});

test("sedan edits rebuild only dependent operations and preserve direct assembly order", (): void => {
  const base: Car.ISedanParams = { kind: "sedan", model: "corolla", wheelDiameter: 0.62, recline: 20 };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(base, 42));
  const original: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(first, base, { type: "model" }));
  assert.ok(first.plan && first.mass);
  assert.ok(first.plan.slots.has("articulation"));
  const branches: readonly Parameters<typeof first.plan.read>[0][] = [
    "front", "roof", "rearBody", "wheels", "doors", "seats", "steering", "pedals",
    "bonnetContacts", "rearContacts", "wheelContacts", "doorContacts", "seatContacts", "steeringContacts", "pedalContacts",
    "inventory", "mass",
  ] as const;
  const edits: [Partial<Car.ISedanParams>, (typeof branches[number])[]][] = [
    [{ id: "renamed" }, []],
    [{ wheelDiameter: 0.63 }, ["wheels", "wheelContacts", "inventory", "mass"]],
    [{ mass: 1300 }, ["mass"]],
    [{ doorSwing: 60 }, ["doorContacts"]],
    [{ recline: 0 }, ["seatContacts"]],
    [{ pedalTravel: 0.05 }, ["pedalContacts"]],
    [{ steeringRatio: 13 }, ["wheelContacts"]],
    [{ bumpTravel: 0.07 }, ["wheelContacts"]],
    [{ steeringAngle: 20 }, ["steering", "steeringContacts", "inventory", "mass"]],
    [{ bonnetSwing: 45 }, ["bonnetContacts"]],
    [{ bootSwing: 85 }, ["rearContacts"]],
    [{ seatHeight: 0.25 }, ["seats", "steering", "pedals", "seatContacts", "steeringContacts",
      "pedalContacts", "inventory", "mass"]],
    [{ steeringDiameter: 0.35 }, ["steering", "steeringContacts", "inventory", "mass"]],
    [{ height: 1.435 }, ["roof", "doors", "inventory", "mass"]],
    [{ drive: "right" }, ["doors", "seats", "steering", "pedals", "doorContacts", "seatContacts",
      "steeringContacts", "pedalContacts", "inventory", "mass"]],
  ];
  for (const [edit, affected] of edits) {
    const params: Car.ISedanParams = { ...base, ...edit };
    const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42, first));
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
    const model: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(snapshot, params, { type: "model" }));
    assert.ok(snapshot.plan);
    assert.equal(snapshot.plan.read("articulation") === first.plan.read("articulation"),
      !affected.some((key) => key.endsWith("Contacts")));
    for (const branch of branches)
      assert.equal(snapshot.plan.read(branch) !== first.plan.read(branch), affected.includes(branch),
        JSON.stringify({ edit, branch }));
    for (const branch of ["weights", "normalization", "centre"] as const)
      assert.equal(snapshot.plan.read(branch) !== first.plan.read(branch), affected.includes("inventory"),
        JSON.stringify({ edit, branch }));
    assert.deepEqual(model, direct);
    assert.deepEqual(model.properties, direct.properties);
    assert.deepEqual(model.masses, direct.masses);
    assert.deepEqual(model.dimensions, direct.dimensions);
    assert.deepEqual(model.provenance, direct.provenance);
    assert.deepEqual(model.convexCells, direct.convexCells);
    assert.deepEqual(model.spans, direct.spans);
    const hit: Parameters<typeof model.broken>[0] = { energy: 1, momentum: { x: 1, y: 0, z: 0 } };
    assert.deepEqual(model.broken(hit), direct.broken(hit));
    assert.deepEqual(model.record, direct.record);
    assert.deepEqual(model.shapes(), direct.shapes());
    assert.deepEqual(model.articulate({ wheel: -30, frontRightSuspension: 0.01 }), direct.articulate({ wheel: -30, frontRightSuspension: 0.01 }));
    assert.deepEqual(model.articulate({ wheel: 999, driverDoor: -1 }), direct.articulate({ wheel: 999, driverDoor: -1 }));
    assert.deepEqual(model.affordanceResult("driverSeatBack"), direct.affordanceResult("driverSeatBack"));
    assert.notEqual(model.parts[0]!.geometry, original.parts[0]!.geometry);
    assert.notEqual(model.convexCells.get("bonnet"), original.convexCells.get("bonnet"));
    assert.notEqual(model.properties, original.properties);
    assert.notEqual(model.masses, original.masses);
  }
});
