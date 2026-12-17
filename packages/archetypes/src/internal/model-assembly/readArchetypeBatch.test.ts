import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeTable as Table } from "../../furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { IArchetypeBatchResult } from "./IArchetypeBatchResult";
import { readArchetypeBatch } from "./readArchetypeBatch";

test("one model supplies opening travel, independently owned wheel rows, mass and sites", (): void => {
  for (const kind of Car.KINDS) {
    const source: Car.IView = Car.prepare().edit({ kind }, 17);
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create({ kind }, 17));
    let publications: number = 0;
    const view: Car.IView = {
      read<K extends keyof Car.IOutputs>(request: Car.IRequest<K>): AutoMovieArchetype.IAdmission<Car.IOutputs[K]> {
        assert.equal(request.type, "model");
        ++publications;
        return source.read(request);
      },
    };
    const ids: Car.Affordance[] = [
      "rearLeftDoor", "rearRightDoor", "rearLeftWindow", "rearRightWindow",
      "boot", "slidingDoor", "cargoLeftDoor", "cargoRightDoor", "tailgate",
      "frontLeftWheel", "frontLeftSpin", "frontLeftWheel",
    ];
    const batch: IArchetypeBatchResult<Car.Affordance, Car.Dimension> = readArchetypeBatch(view, "car", {
      model: true, contacts: ids, properties: true, centerOfMass: true, totalMass: true,
      parts: ["wheel-front-left", "constructor", "wheel-front-left"],
      sites: [{ type: "site", id: "driverSeat" }, { type: "site", id: "frontLeftWheel" }],
    });
    assert.equal(publications, 1);
    assert.equal(batch.contacts?.size, new Set(ids).size);
    for (const id of ids)
      assert.deepEqual(batch.contacts?.get(id), direct.affordanceResult(id));
    assert.equal(batch.parts?.size, 2);
    assert.equal(batch.parts?.get("constructor")?.success, false);
    assert.equal(batch.parts?.get("wheel-front-left")?.value, direct.masses["wheel-front-left"]);
    assert.equal(batch.totalMass?.value, direct.body.mass);
    const model: Car.IOutputs["model"] = requireArchetypeFixture(batch.model!);
    const wheel: Car.IOutputs["affordance"] = requireArchetypeFixture(batch.contacts!.get("frontLeftWheel")!);
    assert.ok(wheel.follows?.type === "table");
    wheel.follows.table[0]!.follower = 1000;
    wheel.frame.translation.z += 1;
    model.affordance("frontLeftSpin").parts!.pop();
    model.properties.centerOfMass.x += 100;
    model.properties.inertia.xx += 100;
    assert.deepEqual(model.affordance("frontLeftWheel"), direct.affordance("frontLeftWheel"));
    assert.deepEqual(batch.contacts?.get("frontLeftSpin"), direct.affordanceResult("frontLeftSpin"));
    assert.deepEqual(batch.properties?.value, direct.properties);
    assert.deepEqual(batch.centerOfMass?.value, direct.properties.centerOfMass);
    assert.deepEqual(batch.sites, [direct.siteResult("driverSeat"), direct.siteResult("frontLeftWheel")]);
  }
});

test("a narrow selection deduplicates named facts without forcing a model or a second contact", (): void => {
  const source: Table.IView = Table.prepare().edit({ kind: "altar" }, 17);
  const calls: string[] = [];
  const view: Table.IView = {
    read<K extends keyof Table.IOutputs>(request: Table.IRequest<K>): AutoMovieArchetype.IAdmission<Table.IOutputs[K]> {
      calls.push(request.type);
      return source.read(request);
    },
  };
  assert.deepEqual(readArchetypeBatch(view, "table", {}), {});
  assert.deepEqual(calls, []);
  const batch: IArchetypeBatchResult<Table.Affordance, Table.Dimension> = readArchetypeBatch(view, "table", {
    contacts: ["front", "front"], parts: ["top", "top"],
    sites: [
      { type: "site", id: "front", u: 0 },
      { type: "site", id: "front", u: 1 },
      { type: "site", id: "front", u: Infinity, v: NaN },
    ],
  });
  assert.deepEqual(calls, ["partMass", "affordance"]);
  assert.equal(batch.model, undefined);
  const direct: Table.IOutputs["model"] = requireArchetypeFixture(Table.create({ kind: "altar" }, 17));
  assert.deepEqual(batch.sites, [
    direct.siteResult("front", 0), direct.siteResult("front", 1),
    direct.siteResult("front", Infinity, NaN),
  ]);
});
