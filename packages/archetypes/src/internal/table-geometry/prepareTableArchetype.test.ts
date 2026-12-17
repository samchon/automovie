import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeTable as Table } from "../../furniture/AutoMovieArchetypeTable";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSnapshot } from "./ITableSnapshot";
import { drawTableArchetype } from "./drawTableArchetype";
import { prepareTableSnapshot } from "./prepareTableSnapshot";
import { readTableOutput } from "./readTableOutput";
import { TABLE_KINDS } from "./TABLE_KINDS";
import type { ITablePlanInputs } from "./ITablePlanInputs";
import { tablePlanFor } from "./tablePlanFor";

test("a table layout survives serialization and detaches edited support records", (): void => {
  const source = { kind: "dining" as const, height: 0.74, length: 1.2, depth: 0.8, mass: 30 };
  const prepared = requireArchetypeFixture(prepareTableSnapshot(source, 31));
  assert.ok(readTableOutput(prepared, {}, { type: "properties" }).success);
  assert.ok(prepared.top && prepared.binding);
  const plan = tablePlanFor(prepared.top);
  const restored = JSON.parse(JSON.stringify(prepared.binding.inputs)) as ITablePlanInputs;
  const identical = plan.bind(restored, prepared.binding);
  assert.equal(identical.read("layout"), prepared.binding.read("layout"));
  assert.equal(identical.read("centre"), prepared.binding.read("centre"));
  assert.equal(identical.read("resolved"), prepared.binding.read("resolved"));
  const leg = restored.solids.find((solid) => solid.type === "leg");
  assert.ok(leg);
  const old = identical.read("centre").x;
  Object.assign(leg, { x: -leg.x });
  const edited = plan.bind(restored, identical);
  assert.notEqual(edited.read("layout"), identical.read("layout"));
  assert.notEqual(edited.read("centre").x, old);
  assert.deepEqual(edited.read("resolved"), plan.bind(structuredClone(restored)).read("resolved"));
  assert.equal(identical.read("centre").x, old);
});


test("a fixed contact projection preserves the table's frames and refuses driven input", (): void => {
  const input: Table.IParams = { kind: "dining" };
  const model = requireArchetypeFixture(Table.create(input));
  const project = AutoMovieArchetype.projection(model);
  assert.ok(project);
  const view = Table.prepare().edit(input);
  const pose = requireArchetypeFixture(view.read({ type: "projection", state: {} }));
  const other = requireArchetypeFixture(Table.prepare().edit(input).read({ type: "projection", state: {} }));
  // JavaScript callers have a mutable Map even when the typed surface is readonly.
  assert.ok(pose.travels instanceof Map);
  pose.travels.set("top", 1);
  assert.equal(other.travels.size, 0);
  assert.equal(requireArchetypeFixture(view.read({ type: "projection", state: {} })).travels.size, 0);
  for (const contact of model.affordances)
    assert.deepEqual(pose.frame(contact.id), contact.frame);
  assert.equal(pose.frame("absent"), undefined);
  assert.deepEqual(view.read({ type: "projection", state: { top: 1 } }), project(new Map([["top", 1]])));
});

test("a rectangular top and four equal legs balance at their volume-weighted heights", (): void => {
  const params: Table.IParams = { kind: "dining", mass: 30, height: 0.74, length: 1.2, depth: 0.8 };
  const view: Table.IView = Table.prepare().edit(params);
  const top: number = requireArchetypeFixture(view.read({ type: "partMass", part: "top" }));
  const centre: Table.IOutputs["centerOfMass"] = requireArchetypeFixture(view.read({ type: "centerOfMass" }));
  const plate: number = 1.2 * 0.8 * 0.04;
  const posts: number = 4 * Math.PI * 0.025 ** 2 * 0.70;
  assert.ok(nclose(top, 30 * plate / (plate + posts), 1e-12));
  assert.ok(nclose(centre.y, (plate * 0.72 + posts * 0.35) / (plate + posts), 1e-12));
  assert.ok(nclose(centre.x, 0, 1e-12) && nclose(centre.z, 0, 1e-12));
});

test("a mass-only edit retains the supports and centre while a height edit replaces them", (): void => {
  const input: Table.IParams = { kind: "dining", height: 0.73, mass: 30 } as const;
  const initial: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot(input, 31));
  assert.ok(readTableOutput(initial, {}, { type: "properties" }).success);
  assert.ok(initial.binding?.slots.get("layout") && initial.binding?.slots.get("centre") && initial.binding?.slots.get("resolved"));
  const same: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot(input, 31, initial));
  assert.equal(same.binding?.slots.get("resolved"), initial.binding?.slots.get("resolved"));
  const heavier: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot({ ...input, mass: 32 }, 31, same));
  assert.equal(heavier.binding?.slots.get("layout"), initial.binding?.slots.get("layout"));
  assert.ok(initial.top);
  assert.equal(heavier.top, initial.top);
  assert.equal(heavier.binding?.slots.get("centre"), initial.binding?.slots.get("centre"));
  assert.equal(heavier.binding?.slots.get("resolved"), undefined);
  const taller: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot({ ...input, height: 0.76 }, 31, heavier));
  assert.equal(taller.binding?.slots.get("layout"), undefined);
  assert.equal(taller.top, undefined);
  assert.equal(taller.binding?.slots.get("centre"), undefined);
  const expected: Table.IOutputs["model"] = requireArchetypeFixture(Table.create({ ...input, height: 0.76 }, 31));
  assert.deepEqual(requireArchetypeFixture(readTableOutput(taller, {}, { type: "properties" })), expected.properties);
});

test("a kind edit within one structural arm retains its supports while another arm replaces them", (): void => {
  // Both bands admit these bounds. A dining table and a desk share four legs.
  const bounds: Readonly<Record<Table.Dimension, number>> = { height: 0.74, length: 1.2, depth: 0.8, mass: 30 };
  const dining: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot({ kind: "dining", ...bounds }, 7));
  assert.ok(readTableOutput(dining, {}, { type: "properties" }).success);
  const desk: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot({ kind: "desk", ...bounds }, 7, dining));
  assert.ok(dining.top && dining.binding?.slots.get("layout") && dining.binding?.slots.get("centre") && dining.binding?.slots.get("resolved"));
  assert.equal(desk.top, dining.top);
  assert.equal(desk.binding?.slots.get("layout"), dining.binding?.slots.get("layout"));
  assert.equal(desk.binding?.slots.get("centre"), dining.binding?.slots.get("centre"));
  assert.equal(desk.binding?.slots.get("resolved"), dining.binding?.slots.get("resolved"));
  const direct: Table.IOutputs["model"] = requireArchetypeFixture(Table.create({ kind: "desk", ...bounds }, 7));
  assert.deepEqual(requireArchetypeFixture(readTableOutput(desk, {}, { type: "model" })), direct);
  assert.deepEqual(requireArchetypeFixture(readTableOutput(desk, {}, { type: "properties" })), direct.properties);
  for (const { id } of direct.parts)
    assert.equal(requireArchetypeFixture(readTableOutput(desk, {}, { type: "partMass", part: id })), direct.masses[id]);
  // A workbench stands on legs and a counter on a base, at bounds both bands admit.
  const shared: Readonly<Record<Table.Dimension, number>> = { height: 0.914, length: 1.2, depth: 0.635, mass: 40 };
  const bench: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot({ kind: "workbench", ...shared }, 7, desk));
  assert.ok(readTableOutput(bench, {}, { type: "properties" }).success);
  const counter: ITableSnapshot = requireArchetypeFixture(prepareTableSnapshot({ kind: "counter", ...shared }, 7, bench));
  assert.equal(counter.top, undefined);
  assert.equal(counter.binding?.slots.get("layout"), undefined);
  assert.equal(counter.binding?.slots.get("resolved"), undefined);
  assert.deepEqual(
    requireArchetypeFixture(readTableOutput(counter, {}, { type: "model" })),
    requireArchetypeFixture(Table.create({ kind: "counter", ...shared }, 7)),
  );
});

test("a drawn axis survives an unrelated edit but cannot overwrite a later size or explicit dimension", (): void => {
  const reader: Table.IReader = Table.prepare();
  for (const kind of ["dining", "serviceCounter", "pupilDesk"] as const)
    for (const seed of [undefined, 0, 42]) {
      const edits: Table.IParams[] = [
        { kind }, { kind, mass: 31 }, { kind },
        { kind, length: 1.25 }, { kind }, { kind, height: 0.74 }, { kind },
        kind === "serviceCounter"
          ? { kind, size: "length36" }
          : kind === "pupilDesk"
            ? { kind, size: "height24" }
            : { kind, mass: 30 },
        { kind },
      ];
      for (const params of edits) {
        const prior: ReturnType<typeof Table.create> = Table.create(params, seed);
        const next: ReturnType<typeof Table.create> = reader.edit(params, seed).read({ type: "model" });
        if (!prior.success || !next.success) {
          assert.deepEqual(next, prior);
          continue;
        }
        assert.deepEqual(next.value.provenance, prior.value.provenance);
        assert.deepEqual(next.value.dimensions, prior.value.dimensions);
      }
    }
});

test("a catalogue-owned figure cannot re-enter the draw as a fixed band input", (): void => {
  const table: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind: "dining" }, 42));
  // Simulate a future size that also fixes a normally drawn band. Any
  // retained override would read the previous catalogue-only scalar.
  const previous: ITableDraw = {
    ...table,
    figures: { length: table.length },
    get length(): never { throw new Error("reused catalogue figure"); },
  };
  const edited: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind: "dining", mass: 31 }, 42, previous));
  assert.ok(nclose(edited.length, table.length, 0));
  assert.deepEqual(edited.draw.provenance, table.draw.provenance);
});

test("selected table facts agree exactly with every direct layout and seed policy", (): void => {
  const reader: Table.IReader = Table.prepare();
  for (const kind of TABLE_KINDS)
    for (const seed of [undefined, 0, 42]) {
      const direct: Table.IOutputs["model"] = requireArchetypeFixture(Table.create({ kind }, seed));
      const view: Table.IView = reader.edit({ kind }, seed);
      const full: Table.IOutputs["model"] = requireArchetypeFixture(view.read({ type: "model" }));
      assert.deepEqual(full, direct);
      assert.deepEqual(full.provenance, direct.provenance);
      assert.deepEqual(full.dimensions, direct.dimensions);
      assert.equal(requireArchetypeFixture(view.read({ type: "totalMass" })), direct.body.mass);
      assert.deepEqual(requireArchetypeFixture(view.read({ type: "properties" })), direct.properties);
      assert.deepEqual(requireArchetypeFixture(view.read({ type: "centerOfMass" })), direct.body.centerOfMass);
      for (const { id } of direct.parts)
        assert.equal(requireArchetypeFixture(view.read({ type: "partMass", part: id })), direct.masses[id]);
      for (const { id } of direct.affordances) {
        assert.deepEqual(requireArchetypeFixture(view.read({ type: "affordance", id })), direct.affordance(id));
        assert.deepEqual(view.read({ type: "site", id, u: 0.25, v: 0.75 }), direct.siteResult(id, 0.25, 0.75));
      }
    }
});

test("selected contacts visit only the top declaration and mass requests never publish a model", (): void => {
  const table: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind: "dining" }, 42));
  const fields: Pick<Table.IParams, "id"> = { get id(): never { throw new Error("model publication"); } };
  let kinds: number = 0;
  const candidate: ITableSnapshot = {
    table: {
      ...table,
      get kind(): ITableDraw["kind"] { ++kinds; return table.kind; },
      get draw(): never { throw new Error("full declaration"); },
    },
  };
  assert.ok(readTableOutput(candidate, fields, { type: "site", id: "front" }).success);
  // The branch is selected once. A second contact and the mass reduction reuse it.
  assert.equal(kinds, 1);
  assert.ok(readTableOutput(candidate, fields, { type: "affordance", id: "stack" }).success);
  assert.equal(kinds, 1);
  assert.ok(readTableOutput(candidate, fields, { type: "totalMass" }).success);
  assert.equal(kinds, 1);
  assert.equal(candidate.binding?.slots.get("layout"), undefined);
  assert.ok(readTableOutput(candidate, fields, { type: "partMass", part: "top" }).success);
  assert.equal(kinds, 1);
  const count: number = kinds;
  assert.ok(readTableOutput(candidate, fields, { type: "centerOfMass" }).success);
  assert.ok(readTableOutput(candidate, fields, { type: "properties" }).success);
  assert.equal(kinds, count);
  assert.throws(() => readTableOutput(candidate, fields, { type: "model" }), /model publication/);
});

test("selected and published site requests report every non-finite coordinate in order", (): void => {
  const params: Table.IParams = { kind: "altar" };
  const model: Table.IOutputs["model"] = requireArchetypeFixture(Table.create(params, 42));
  const view: Table.IView = Table.prepare().edit(params, 42);
  const result: ReturnType<typeof model.siteResult> = view.read({ type: "site", id: "front", u: NaN, v: NaN });
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map(({ axis }) => axis), ["front.u", "front.v"]);
  assert.deepEqual(result, model.siteResult("front", NaN, NaN));
  assert.deepEqual(view.read({ type: "site", id: "front" }), model.siteResult("front"));
});

test("invalid unrelated overrides are ordered and include inherited and hidden fields", (): void => {
  const reader: Table.IReader = Table.prepare();
  const fields: Table.IParams = { kind: "dining", length: -1 };
  Object.setPrototypeOf(fields, { height: 1 });
  Object.defineProperty(fields, "mass", { value: -1 });
  const refused: ReturnType<typeof Table.create> = Table.create(fields, 42);
  assert.ok(!refused.success);
  assert.deepEqual(reader.edit(fields, 42).read({ type: "site", id: "top" }), refused);
  const counter: Table.IParams = { kind: "serviceCounter", size: "length36", length: 0.9144 };
  assert.deepEqual(reader.edit(counter).read({ type: "totalMass" }), Table.create(counter));
});

test("an accepted edit remains isolated across interleaved views, refusals and retries", (): void => {
  const reader: Table.IReader = Table.prepare();
  const fields: Table.IParams = { kind: "dining", height: 0.72, mass: 32 };
  const first: Table.IView = reader.edit(fields, 42);
  fields.height = 0.76;
  const second: Table.IView = reader.edit(fields, 42);
  const expected: Table.IOutputs["model"] = requireArchetypeFixture(Table.create(fields, 42));
  const actual: Table.IOutputs["model"] = requireArchetypeFixture(second.read({ type: "model" }));
  assert.deepEqual(actual, expected);
  actual.affordance("stack").extent!.pop();
  actual.parts[0]!.transform!.translation.y = 2;
  assert.equal(requireArchetypeFixture(first.read({ type: "site", id: "top" })).translation.y, 0.72);
  assert.ok(!first.read({ type: "partMass", part: "__proto__" }).success);
  assert.deepEqual(second.read({ type: "site", id: "top", u: 2 }), expected.siteResult("top", 2));
  assert.deepEqual(requireArchetypeFixture(second.read({ type: "model" })), expected);
  assert.deepEqual(requireArchetypeFixture(reader.edit(fields, 42).read({ type: "model" })), expected);
});

test("one capture per field survives throwing and reentrant input accessors", (): void => {
  const reader: Table.IReader = Table.prepare();
  let calls: number = 0;
  const first: Table.IView = reader.edit({
    kind: "dining",
    get mass(): number {
      ++calls;
      const nested: Table.IView = reader.edit({ kind: "dining", mass: 31 });
      assert.equal(requireArchetypeFixture(nested.read({ type: "totalMass" })), 31);
      return 30;
    },
  });
  assert.equal(requireArchetypeFixture(first.read({ type: "totalMass" })), 30);
  assert.equal(requireArchetypeFixture(first.read({ type: "model" })).body.mass, 30);
  assert.equal(calls, 1);
  assert.throws(() => reader.edit({
    kind: "dining",
    get height(): number { throw new Error("height read"); },
  }), /height read/);
  assert.equal(requireArchetypeFixture(first.read({ type: "totalMass" })), 30);
});
