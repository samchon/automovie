import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeBatchResult } from "../model-assembly/IArchetypeBatchResult";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { ICarSnapshot } from "./ICarSnapshot";
import { prepareCarSnapshot } from "./prepareCarSnapshot";
import { readCarBatch } from "./readCarBatch";

test("sedan cabin, mass and site reads need no publication or steering rows", (): void => {
  let publications: number = 0;
  const params: Car.ISedanParams = {
    kind: "sedan", model: "corolla",
    get id(): string { ++publications; return "sedan"; },
  };
  const draw: Car.ISedanParams = { kind: "sedan", model: "corolla" };
  const snapshot: ICarSnapshot = requireArchetypeFixture(prepareCarSnapshot(draw, 17));
  const model: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(draw, 17));
  const sparse: IArchetypeBatchResult<Car.Affordance, Car.Dimension> = readCarBatch(snapshot, params, {
    contacts: ["frontLeftSpin", "frontLeftSpin"],
    sites: [{ type: "site", id: "rearLeftSpin" }], totalMass: true,
  });
  assert.equal(publications, 0);
  assert.equal(sparse.contacts?.size, 1);
  assert.deepEqual(sparse.sites, [model.siteResult("rearLeftSpin")]);
  const cabin: IArchetypeBatchResult<Car.Affordance, Car.Dimension> = readCarBatch(snapshot, params, {
    contacts: ["driverSeat", "passengerSeat", "driverSeat", "bed"],
    sites: [{ type: "site", id: "driverSeat" }, { type: "site", id: "wheel" }],
    parts: ["wheel-front-left"], centerOfMass: true,
  });
  assert.equal(publications, 0);
  assert.equal(cabin.model, undefined);
  assert.equal(cabin.contacts?.size, 3);
  assert.deepEqual(cabin.contacts?.get("bed"), model.affordanceResult("bed"));
  assert.deepEqual(cabin.sites, [model.siteResult("driverSeat"), model.siteResult("wheel")]);
  assert.equal(cabin.parts?.get("wheel-front-left")?.value, model.masses["wheel-front-left"]);
  assert.deepEqual(Object.keys(snapshot).sort((a: string, b: string): number => a.localeCompare(b)), ["bound", "car", "centres", "plan", "shell"]);
  assert.equal(snapshot.bound?.d, snapshot.car.d);
  assert.equal(snapshot.bound?.centres, snapshot.centres);
  assert.equal(snapshot.bound?.rows, undefined);
  assert.equal(snapshot.plan?.slots.has("mass"), false);
  assert.deepEqual(Object.keys(snapshot.centres!), ["front-left", "rear-left", "front-right", "rear-right"]);
  assert.equal(snapshot.rows, undefined);
  cabin.centerOfMass!.value!.x = 10;
  cabin.contacts!.get("driverSeat")!.value!.frame.translation.y = 20;
  const next: IArchetypeBatchResult<Car.Affordance, Car.Dimension> = readCarBatch(snapshot, params, {
    contacts: ["driverSeat"], centerOfMass: true,
  });
  assert.equal(publications, 0);
  assert.deepEqual(next.centerOfMass?.value, model.properties.centerOfMass);
  assert.deepEqual(next.contacts?.get("driverSeat"), model.affordanceResult("driverSeat"));
  const whole: typeof next = readCarBatch(snapshot, params, { model: true });
  assert.equal(publications, 1);
  assert.deepEqual(whole.model?.value, requireArchetypeFixture(Car.create({ ...draw, id: "sedan" }, 17)));
  assert.deepEqual(Object.keys(snapshot.rows ?? {}), ["front-left", "front-right"]);
});
