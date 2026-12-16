import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieModelPart, IAutoMoviePhysicalShape } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import type { IArchetypeRoundHull } from "../path-clearance/IArchetypeRoundHull";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { ICarSnapshot } from "./ICarSnapshot";
import type { ISedanParts } from "./ISedanParts";
import { prepareCarSnapshot } from "./prepareCarSnapshot";
import { readCarOutput } from "./readCarOutput";

test("sedan rim preparation is lazy, dimension-bound and private to each publication", (): void => {
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla", wheelDiameter: 0.62 };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(params, 42));
  const car: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(first, params, { type: "model" }));
  assert.ok(first.sedan);
  const tyre: IArchetypeCylinderRim = first.sedan.read("tyreRim");
  const steering: IArchetypeCylinderRim = first.sedan.read("steeringRim");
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
  const saved: IArchetypeRoundHull | undefined = first.sedan.read("tyreRim").prepared;
  assert.ok(saved && first.sedan.read("steeringRim").prepared);
  assert.notEqual(initial.hull, saved.hull);
  initial.hull.faces[0]!.loop[0]!.x = 10;
  initial.hull.flat!.planes.fill(17);
  initial.points[0]!.x = 12;
  for (const wheelDiameter of [0.62, 0.63]) {
    const edit: Car.ISedanParams = { ...params, wheelDiameter, doorSwing: 60 };
    const next: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(edit, 42, first));
    const model: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(next, edit, { type: "model" }));
    assert.ok(next.sedan);
    assert.equal(next.sedan.read("steeringRim"), steering);
    assert.equal(next.sedan.read("tyreRim") === tyre, wheelDiameter === 0.62);
    assert.deepEqual(model.shapes(), requireArchetypeFixture(Car.create(edit, 42)).shapes());
    assert.equal(first.sedan.read("tyreRim").prepared, saved);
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

test("a wheel edit reduces the unchanged bonnet without reading its local inertia again", (): void => {
  const base: Car.ISedanParams = { kind: "sedan", model: "corolla", wheelDiameter: 0.62 };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(base, 42));
  requireArchetypeFixture(readCarOutput(first, base, { type: "properties" }));
  assert.ok(first.sedan);
  const front: ISedanParts = first.sedan.read("front");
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
  assert.ok(next.sedan);
  const retained: ISedanParts = next.sedan.read("front");
  const wheels: ISedanParts = next.sedan.read("wheels");
  assert.equal(retained, front);
  assert.equal(retained.solids, front.solids);
  assert.notEqual(wheels.solids, first.sedan.read("wheels").solids);
});

test("sedan edits rebuild only dependent operations and preserve direct assembly order", (): void => {
  const base: Car.ISedanParams = { kind: "sedan", model: "corolla", wheelDiameter: 0.62, recline: 20 };
  const first: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(base, 42));
  const original: Car.IOutputs["model"] = requireArchetypeFixture(readCarOutput<"model">(first, base, { type: "model" }));
  assert.ok(first.sedan && first.mass);
  assert.ok(first.sedan.slots.has("articulation"));
  const branches: readonly Parameters<typeof first.sedan.read>[0][] = [
    "front", "roof", "boot", "wheels", "doors", "seats", "steering", "pedals",
    "bonnetContacts", "bootContacts", "wheelContacts", "doorContacts", "seatContacts", "steeringContacts", "pedalContacts",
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
    [{ bootSwing: 85 }, ["bootContacts"]],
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
    assert.ok(snapshot.sedan);
    assert.equal(snapshot.sedan.read("articulation") === first.sedan.read("articulation"),
      !affected.some((key) => key.endsWith("Contacts")));
    for (const branch of branches)
      assert.equal(snapshot.sedan.read(branch) !== first.sedan.read(branch), affected.includes(branch),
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
