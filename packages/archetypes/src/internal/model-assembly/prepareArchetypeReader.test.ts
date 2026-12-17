import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeTable as Table } from "../../furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { ICarDraw } from "../road-vehicle-geometry/ICarDraw";
import type { ICarSnapshot } from "../road-vehicle-geometry/ICarSnapshot";
import { prepareCarSnapshot } from "../road-vehicle-geometry/prepareCarSnapshot";
import { readCarOutput } from "../road-vehicle-geometry/readCarOutput";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { ITableSnapshot } from "../table-geometry/ITableSnapshot";
import { prepareTableSnapshot } from "../table-geometry/prepareTableSnapshot";
import { readTableOutput } from "../table-geometry/readTableOutput";
import { prepareArchetypeReader } from "./prepareArchetypeReader";
import { readArchetypeBatch } from "./readArchetypeBatch";

test("publishes only requested part masses on a successful read of this edit", (): void => {
  const calls: string[] = [];
  let fail: boolean = true;
  const reader = prepareArchetypeReader<Table.IParams, Table.IParams, ITableSnapshot, Table.Affordance, Table.Dimension>(
    (params) => ({ ...params }),
    prepareTableSnapshot,
    (candidate, fields, request, partMass) => {
      const result = readTableOutput(candidate, fields, request, (part, resolve) =>
        partMass(part, (name) => {
          calls.push(name);
          return resolve(name);
        }));
      if (fail) throw new Error("publication");
      return result;
    },
  );
  const view = reader.edit({ kind: "dining", mass: 30 }, 42);
  let reads: number = 0;
  const top: Table.IRequest<"partMass"> = {
    type: "partMass",
    get part(): string { ++reads; return "top"; },
  };
  assert.throws(() => view.read(top), /publication/);
  fail = false;
  const first = view.read(top);
  assert.ok(first.success);
  const expected: number = first.value;
  Object.assign(first, { value: -1 });
  assert.equal(view.read(top).value, expected);
  assert.deepEqual(calls, ["top", "top"]);
  for (let i: number = 0; i < 2; ++i)
    assert.equal(view.read({ type: "partMass", part: "absent" }).success, false);
  const next = reader.edit({ kind: "dining", mass: 31 }, 42);
  const changed = next.read(top);
  assert.ok(changed.success && changed.value !== expected);
  assert.equal(view.read(top).value, expected);
  assert.equal(next.read(top).value, changed.value);
  assert.equal(reads, 6);
  assert.deepEqual(calls, ["top", "top", "absent", "absent", "top"]);
});

test("every car part is allocated once however often and in whatever order it is read", (): void => {
  for (const kind of Car.KINDS) {
    const calls: string[] = [];
    const view: Car.IView = prepareArchetypeReader<
      Car.IParams, ICarDraw["fields"], ICarSnapshot, Car.Affordance, Car.Dimension
    >(
      (params) => ({ ...params }),
      prepareCarSnapshot,
      (candidate, fields, request, partMass) =>
        readCarOutput(candidate, fields, request, (part, resolve) =>
          partMass(part, (name) => {
            calls.push(name);
            return resolve(name);
          })),
    ).edit({ kind }, 42);
    const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create({ kind }, 42));
    const ids: string[] = direct.parts.map(({ id }) => id);
    for (const order of [ids, ids.slice().reverse(), ids])
      for (const part of order)
        assert.equal(requireArchetypeFixture(view.read({ type: "partMass", part })), direct.masses[part]);
    assert.deepEqual(calls, ids);
  }
});

test("interleaved readers keep separate generations and admit a rejected edit once", (): void => {
  const previous: (ITableSnapshot | undefined)[] = [];
  function create(): Table.IReader {
    return prepareArchetypeReader<Table.IParams, Table.IParams, ITableSnapshot, Table.Affordance, Table.Dimension>(
      (params) => ({ ...params }),
      (fields, seed, prior) => {
        previous.push(prior);
        return prepareTableSnapshot(fields, seed, prior);
      },
      readTableOutput,
    );
  }
  const a: Table.IReader = create();
  const b: Table.IReader = create();
  const first: Table.IView = a.edit({ kind: "dining", mass: 30 });
  assert.ok(first.read({ type: "properties" }).success);
  assert.ok(b.edit({ kind: "altar" }).read({ type: "properties" }).success);
  const invalid: Table.IView = a.edit({ kind: "dining", mass: -1 });
  const batch: ReturnType<typeof readArchetypeBatch<Table.Affordance, Table.Dimension>> =
    readArchetypeBatch(invalid, "table", {
      model: true, properties: true, totalMass: true, parts: ["top", "leg"],
      sites: [{ type: "site", id: "front" }],
    });
  assert.equal(previous.length, 3);
  assert.ok(batch.model && !batch.model.success && batch.properties && !batch.properties.success);
  assert.deepEqual(batch.model, batch.properties);
  Object.assign(batch.model.errors[0]!, { reason: "stale" });
  const { feasible } = batch.model.errors[0]!;
  assert.ok(feasible?.kind === "range");
  Object.assign(feasible, { minimum: -100 });
  assert.notDeepEqual(feasible, batch.properties.errors[0]!.feasible);
  assert.notEqual(batch.properties.errors[0]!.reason, "stale");
  assert.deepEqual(invalid.read({ type: "totalMass" }), batch.properties);
  assert.ok(b.edit({ kind: "altar" }).read({ type: "properties" }).success);
  assert.ok(a.edit({ kind: "dining", mass: 30 }).read({ type: "properties" }).success);
  assert.equal(previous.length, 5);
  assert.deepEqual(previous.slice(0, 2), [undefined, undefined]);
  assert.ok(previous[2] && previous[3]);
  assert.ok(previous[2].binding?.slots.has("resolved") && previous[3].binding?.slots.has("resolved"));
  assert.notEqual(previous[2], previous[3]);
  assert.equal(previous[2], previous[4]);
  assert.equal(previous[3].table.kind, "altar");
  const untyped: Table.IParams = Object.defineProperty({ kind: "dining" as const }, "mass", {
    enumerable: true, value: (): number => 3,
  });
  const opaque: Table.IView = a.edit(untyped);
  assert.equal(opaque.read({ type: "model" }).success, false);
  assert.equal(opaque.read({ type: "totalMass" }).success, false);
  assert.equal(previous.length, 7);
  const wrongSize: Table.IView = a.edit(Object.defineProperty({ kind: "serviceCounter" as const }, "size", {
    enumerable: true, value: "height24",
  }));
  const issue: ReturnType<Table.IView["read"]> = wrongSize.read({ type: "totalMass" });
  assert.ok(!issue.success);
  const choices: typeof issue.errors[number]["feasible"] = issue.errors[0]!.feasible;
  assert.ok(choices?.kind === "alternatives");
  const original: typeof issue = structuredClone(issue);
  Object.assign(choices.values, { 0: "wrong" });
  assert.deepEqual(wrongSize.read({ type: "model" }), original);
  assert.equal(previous.length, 8);
});

test("a reentrant read on the same view cannot lose a later committed mass reduction", (): void => {
  const previous: (ITableSnapshot | undefined)[] = [];
  const reader: Table.IReader = prepareArchetypeReader<
    Table.IParams, Table.IParams, ITableSnapshot, Table.Affordance, Table.Dimension
  >(
    (params: Table.IParams): Table.IParams => ({ ...params }),
    (fields: Table.IParams, seed: number | undefined, prior: ITableSnapshot | undefined):
      ReturnType<typeof prepareTableSnapshot> => {
      previous.push(prior);
      return prepareTableSnapshot(fields, seed, prior);
    },
    readTableOutput,
  );
  const params: Table.IParams = { kind: "dining", mass: 30 };
  const first: Table.IView = reader.edit(params);
  let tags: number = 0;
  const request: Table.IRequest<"totalMass"> = {
    get type(): "totalMass" {
      ++tags;
      assert.ok(first.read({ type: "properties" }).success);
      return "totalMass";
    },
  };
  // The explicit 30 kg input is returned without arithmetic.
  assert.ok(Object.is(first.read(request).value, 30));
  assert.equal(tags, 1);
  assert.ok(reader.edit(params).read({ type: "totalMass" }).success);
  assert.equal(previous.length, 2);
  assert.ok(previous[1]?.binding?.slots.has("resolved"));
  const failed: Table.IView = reader.edit({ ...params, mass: 31 });
  assert.ok(!failed.read({ type: "partMass", part: "absent" }).success);
  assert.ok(!failed.read({ type: "partMass", part: "absent" }).success);
  assert.ok(reader.edit(params).read({ type: "totalMass" }).success);
  assert.equal(previous.length, 4);
  assert.equal(previous[2], previous[3]);
});

test("untyped requests cannot dispatch inherited methods or choose a second tag", (): void => {
  for (const view of [
    Table.prepare().edit({ kind: "dining" }),
    Car.prepare().edit({ kind: "sedan" }),
  ]) {
    for (const tag of ["toString", "constructor", "__proto__", "hasOwnProperty", "unsupported"]) {
      let calls: number = 0;
      const request: Table.IRequest<"totalMass"> = Object.defineProperty({ type: "totalMass" as const }, "type", {
        get(): string { return ++calls === 1 ? tag : "totalMass"; },
      });
      const result: AutoMovieArchetype.IAdmission<number> = view.read(request);
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.equal(calls, 1);
      if (!result.success) assert.equal(result.errors[0]!.value, tag);
    }
  }
});

test("a successful inner edit retains the reader's slots after an older capture completes", (): void => {
  const received: (ITableSnapshot | undefined)[] = [];
  const reader: Table.IReader = prepareArchetypeReader<
    Table.IParams, Table.IParams, ITableSnapshot, Table.Affordance, Table.Dimension
  >(
    (params) => ({ ...params }),
    (fields, seed, prior) => {
      received.push(prior);
      return prepareTableSnapshot(fields, seed, prior);
    },
    readTableOutput,
  );
  const old: Table.IView = reader.edit({
    kind: "dining",
    get mass(): number {
      const current: Table.IView = reader.edit({ kind: "dining", mass: 31 });
      assert.equal(current.read({ type: "totalMass" }).value, 31);
      assert.ok(current.read({ type: "properties" }).success);
      return 30;
    },
  });
  assert.equal(old.read({ type: "totalMass" }).value, 30);
  assert.equal(received.length, 2);
  assert.ok(received[1] && received[1].binding);
  assert.ok(received[1].binding.slots.has("resolved"));
  const same: Table.IView = reader.edit({ kind: "dining", mass: 31 });
  assert.equal(same.read({ type: "totalMass" }).value, 31);
  assert.equal(received[2], received[1]);
  assert.ok(!reader.edit({ kind: "dining", mass: -3 }).read({ type: "properties" }).success);
  assert.ok(reader.edit({ kind: "dining", mass: 35 }).read({ type: "properties" }).success);
  assert.equal(received[4], received[3]);
  assert.equal(received[4]?.binding?.slots.get("resolved"), received[1].binding.slots.get("resolved"));
});
