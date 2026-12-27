import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { createSession } from "./internal/session";
import { productionServices } from "./internal/session/productionServices";
import { box } from "./internal/test/box";
import { sequence } from "./internal/test/sequence";

function arrayModel(width: number, length: number = 64): IAutoMovieModelDeclaration {
  return {
    ...box(),
    parts: Array.from({ length }, (_, i) => ({
      id: "part" + i,
      shape: { type: "box", width: i ? 1 : width, height: 2, depth: 3 },
    })),
  };
}

test("repeated extents and readers share the binding until a part changes", () => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") work.push(event.name);
  } });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  try {
    const input = arrayModel(2);
    assert.ok(compiler.add(input).success);
    assert.ok(fresh.add(input).success);
    const preparation = { tables: ["state"], sites: [] } as const;
    function read(source: AutoMovieCompiler) {
      const bounds = source.model.product("box", { type: "restExtent" });
      assert.ok(bounds.success);
      const reader = source.model.prepare("box", preparation);
      assert.ok(reader.success);
      return [bounds.value, reader.value.read({ type: "state", state: {} })];
    }
    const expected = read(fresh);
    assert.deepEqual(read(compiler), expected);
    assert.ok(compiler.add(sequence("unrelated")).success);
    work.length = 0;
    const start = performance.now();
    for (let i = 0; i < 20; ++i) assert.deepEqual(read(compiler), expected);
    const { rss, heapUsed } = process.memoryUsage();
    console.info({ warmMs: performance.now() - start, rss, heapUsed, calls: work.length, first: work.slice(0, 6) });
    assert.deepEqual(work, []);
    const lookup = { target: "model", id: "box" } as const;
    function material(source: AutoMovieCompiler) {
      return [
        source.model.product(lookup, { type: "dimensions" }),
        source.model.product(lookup, { type: "lines" }),
        source.model.product(lookup, { type: "affordances" }),
      ];
    }
    const tables = material(fresh);
    assert.ok(tables.every((table) => table.success));
    assert.deepEqual(material(compiler), tables);
    work.length = 0;
    const begin = performance.now();
    for (let i = 0; i < 20; ++i) assert.deepEqual(material(compiler), tables);
    console.info({ materialMs: performance.now() - begin, first: work.slice(0, 3) });
    assert.deepEqual(work, []);
    const next = arrayModel(4);
    assert.ok(compiler.update(next).success);
    assert.ok(fresh.update(next).success);
    const changed = read(compiler);
    assert.notDeepEqual(changed, expected);
    assert.deepEqual(changed, read(fresh));
    assert.deepEqual(material(compiler), material(fresh));
    assert.ok(work.length > 0);
  } finally {
    compiler.close();
    fresh.close();
  }
});

test("nested model errors follow source moves and recover when the missing part is published", () => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") executions.push(event.name);
  } });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  function parent(line: number): IAutoMovieModelDeclaration {
    return {
      ...box(), id: "outer",
      parts: [{ id: "inner", shape: { type: "assembly", model: {
        type: "reference", target: "model", id: "box",
        location: { file: "use.ts", line, column: 1 },
      } } }],
    };
  }
  const extent = (source: AutoMovieCompiler) => source.model.product("outer", { type: "restExtent" });
  try {
    assert.ok(compiler.add(parent(1)).success);
    const missing = extent(compiler);
    assert.ok(!missing.success);
    executions.length = 0;
    assert.ok(compiler.update(parent(7)).success);
    assert.ok(fresh.add(parent(7)).success);
    const moved = extent(compiler);
    assert.ok(!moved.success);
    assert.notDeepEqual(moved.errors, missing.errors);
    assert.deepEqual(moved, extent(fresh));
    assert.deepEqual(executions, []);
    for (const source of [compiler, fresh]) assert.ok(source.add(box(3)).success);
    const original = extent(compiler);
    assert.ok(original.success);
    assert.deepEqual(original, extent(fresh));
    const snapshot = compiler.model.compile("outer");
    const cold = fresh.model.compile("outer");
    assert.ok(snapshot.success && cold.success);
    assert.deepEqual(snapshot, cold);
    assert.deepEqual(snapshot.warnings, original.warnings);
    assert.deepEqual(snapshot.warnings?.map(({ producer, path, sources }) => [producer, path, sources]),
      ["color", "roughness"].map((field) => [
        "model.material", "$.parts[0].shape.model.parts[0]." + field, [{ file: "use.ts", line: 7, column: 1 }],
      ]));
    for (const source of [compiler, fresh]) assert.ok(source.update(box(5)).success);
    const changed = extent(compiler);
    assert.ok(changed.success);
    assert.notDeepEqual(changed, original);
    assert.deepEqual(changed, extent(fresh));
    // The live query reports binding issues. A publication already told them at compile time.
    const published = compiler.model.product(snapshot.value, { type: "restExtent" });
    assert.deepEqual(published, fresh.model.product(cold.value, { type: "restExtent" }));
    assert.ok(published.success);
    assert.deepEqual(published.value, original.value);
    assert.notDeepEqual(published.value, changed.value);
    assert.deepEqual(published.warnings ?? [], []);
    assert.deepEqual(snapshot.warnings, original.warnings);
  } finally {
    compiler.close();
    fresh.close();
  }
});

test("each product is worked out once for its own key: cold, repeated, missing, changed and in another session", () => {
  let executed: number = 0;
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") ++executed;
  } });
  let elsewhere: number = 0;
  const secondSession = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") ++elsewhere;
  } });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  /** How much was worked out since it was asked last. */
  const work = (): number => {
    const count: number = executed;
    executed = 0;
    return count;
  };
  try {
    const study: IAutoMovieModelDeclaration = { ...box(2), id: "study-box" };
    assert.equal(compiler.replace([study]).success, true);
    assert.equal(secondSession.replace([study]).success, true);
    assert.equal(fresh.replace([study]).success, true);

    const expectedStudy = fresh.model.product("study-box", { type: "solids" });
    assert.equal(expectedStudy.success, true);
    const expectedMissing = fresh.model.product("missing-box", { type: "solids" });
    assert.equal(expectedMissing.success, false);

    // The first read of a key works it out, and the next one does not.
    work();
    const first = compiler.model.product("study-box", { type: "solids" });
    assert.deepEqual(first, expectedStudy);
    assert.ok(work() > 0);

    const repeated = compiler.model.product("study-box", { type: "solids" });
    assert.deepEqual(repeated, expectedStudy);
    assert.equal(work(), 0);

    // A model that is missing is found missing once.
    const missingFirst = compiler.model.product("missing-box", { type: "solids" });
    assert.deepEqual(missingFirst, expectedMissing);
    assert.ok(work() > 0);

    const missingSecond = compiler.model.product("missing-box", { type: "solids" });
    assert.deepEqual(missingSecond, expectedMissing);
    assert.equal(work(), 0);

    // A separate session starts cold and never shares memos with the first session.
    assert.deepEqual(secondSession.model.product("study-box", { type: "solids" }), expectedStudy);
    assert.ok(elsewhere > 0);
    elsewhere = 0;
    assert.deepEqual(secondSession.model.product("study-box", { type: "solids" }), expectedStudy);
    assert.equal(elsewhere, 0);

    // Adding the missing model invalidates its refusal while preserving study-box.
    const added: IAutoMovieModelDeclaration = { ...box(3), id: "missing-box" };
    assert.equal(compiler.add(added).success, true);
    assert.equal(fresh.add(added).success, true);
    work();
    assert.deepEqual(compiler.model.product("study-box", { type: "solids" }), expectedStudy);
    assert.equal(work(), 0);

    const recovered = compiler.model.product("missing-box", { type: "solids" });
    assert.equal(recovered.success, true);
    assert.deepEqual(recovered, fresh.model.product("missing-box", { type: "solids" }));
    assert.ok(work() > 0);

    // Editing study-box invalidates study-box while leaving missing-box reused.
    const expectedExtent = fresh.model.product("study-box", { type: "restExtent" });
    assert.deepEqual(compiler.model.product("study-box", { type: "restExtent" }), expectedExtent);
    const resized: IAutoMovieModelDeclaration = { ...box(5), id: "study-box" };
    assert.equal(compiler.update(resized).success, true);
    assert.equal(fresh.update(resized).success, true);
    work();
    const updatedExtent = compiler.model.product("study-box", { type: "restExtent" });
    assert.deepEqual(updatedExtent, fresh.model.product("study-box", { type: "restExtent" }));
    assert.notDeepEqual(updatedExtent, expectedExtent);
    assert.ok(work() > 0);
    assert.deepEqual(compiler.model.product("missing-box", { type: "solids" }), recovered);
    assert.equal(work(), 0);
  } finally {
    compiler.close();
    secondSession.close();
    fresh.close();
  }
});

test("an inline model shadows base edits to the same id without re-executing", () => {
  const executions: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  try {
    const inline = box(3);
    const expected = fresh.model.product(inline, { type: "restExtent" });
    assert.equal(expected.success, true);
    assert.deepEqual(compiler.model.product(inline, { type: "restExtent" }), expected);
    assert.ok(executions.length > 0);
    executions.length = 0;

    // Adding, updating and removing a base model with the same id cannot affect the shadowing inline model.
    assert.equal(compiler.add(box(1)).success, true);
    assert.deepEqual(compiler.model.product(inline, { type: "restExtent" }), expected);
    assert.deepEqual(executions, []);

    assert.equal(compiler.update(box(2)).success, true);
    assert.deepEqual(compiler.model.product(inline, { type: "restExtent" }), expected);
    assert.deepEqual(executions, []);

    assert.equal(compiler.remove("model", "box").success, true);
    assert.deepEqual(compiler.model.product(inline, { type: "restExtent" }), expected);
    assert.deepEqual(executions, []);
  } finally {
    compiler.close();
    fresh.close();
  }
});

test("the product of a publication names its assembly and holds no copy of it, however many parts it has", () => {
  /** Bytes that one extent adds to a session, and those that it holds alone. */
  function costOf(parts: number): readonly number[] {
    const session = createSession({}, productionServices);
    try {
      const { database } = session;
      assert.ok(database.submit("", [arrayModel(2, parts)]).success);
      const { model } = session.open("");
      const compiled = model.compile("box");
      assert.ok(compiled.success);
      const before = database.memory().retained;
      const known = new Set(database.store.records.values());
      assert.ok(model.product(compiled.value, { type: "restExtent" }).success);
      const { records, charges } = database.store;
      const products = [...records.values()].filter((record) => !known.has(record));
      assert.equal(products.length, 1);
      const { input, edges, answer } = products[0]!.owners;
      const own: number = [...input, ...edges, ...answer]
        .filter(([owner]) => charges.get(owner)!.references === 1)
        .reduce((sum, [, bytes]) => sum + bytes, 0);
      assert.ok(own > 0);
      return [own, database.memory().retained - before];
    } finally {
      session.database.close();
    }
  }
  assert.deepEqual(costOf(1000), costOf(10));
});

test("publication products reuse equal content, isolate sessions and survive caller mutations and edits", () => {
  const events: string[] = [];
  const session = createSession({
    observe(event) {
      if (event.type === "execute" || event.type === "reuse") events.push(event.type);
    },
  }, productionServices);
  const view = session.open("");
  const foreign = new AutoMovieCompiler();
  const uncached = new AutoMovieCompiler({ capacity: 0 });
  try {
    const firstModel: IAutoMovieModelDeclaration = { ...arrayModel(2), id: "box-a" };
    const equalModel: IAutoMovieModelDeclaration = { ...arrayModel(2), id: "box-b" };
    const largerModel: IAutoMovieModelDeclaration = { ...arrayModel(6), id: "box-a" };
    assert.equal(session.database.submit("", [firstModel, equalModel]).success, true);
    assert.equal(uncached.replace([firstModel, equalModel]).success, true);

    const compiledA = view.model.compile("box-a");
    const compiledB = view.model.compile("box-b");
    const freshA = uncached.model.compile("box-a");
    assert.ok(compiledA.success && compiledB.success && freshA.success);
    assert.equal(compiledA.value.key, compiledB.value.key);

    // Foreign session rejects a publication even when its key would match.
    assert.equal(foreign.replace([firstModel]).success, true);
    const rejectedForeign = foreign.model.product(compiledA.value, { type: "restExtent" });
    assert.equal(rejectedForeign.success, false);
    assert.equal(rejectedForeign.errors[0]?.kind, "reference");
    assert.equal(rejectedForeign.errors[0]?.producer, "model.publication");

    // Mutating the published model view cannot corrupt detached publication products.
    Array.prototype.splice.call(compiledA.value.model.parts, 0, compiledA.value.model.parts.length);
    assert.equal(compiledA.value.model.parts.length, 0);

    events.length = 0;
    const extent1 = view.model.product(compiledA.value, { type: "restExtent" });
    const expectedExtent = uncached.model.product(freshA.value, { type: "restExtent" });
    assert.ok(extent1.success && expectedExtent.success);
    assert.deepEqual(extent1, expectedExtent);
    assert.deepEqual(events.splice(0), ["execute"]);

    // Mutating a returned product cannot corrupt cached subsequent reads.
    extent1.value.min.x = 999;
    const extent2 = view.model.product(compiledA.value, { type: "restExtent" });
    assert.deepEqual(extent2, expectedExtent);
    assert.deepEqual(events.splice(0), ["reuse"]);

    // Another publication with identical key reuses computed products while keeping its own scene id.
    const extentB = view.model.product(compiledB.value, { type: "restExtent" });
    assert.deepEqual(extentB, expectedExtent);
    assert.deepEqual(events.splice(0), ["reuse"]);
    const sceneB = view.model.product(compiledB.value, { type: "scene" });
    assert.ok(sceneB.success);
    assert.equal(sceneB.value.id, "box-b");

    // Driven parts and capacity:0 parity match identically across repeat reads.
    const drivers1 = view.model.product(compiledA.value, { type: "drivenParts" });
    const expectedDrivers = uncached.model.product(freshA.value, { type: "drivenParts" });
    assert.ok(drivers1.success && expectedDrivers.success);
    assert.deepEqual(drivers1, expectedDrivers);
    assert.deepEqual(events.splice(0), ["execute"]);
    assert.deepEqual(view.model.product(compiledA.value, { type: "drivenParts" }), expectedDrivers);
    assert.deepEqual(events.splice(0), ["reuse"]);

    // Live edits do not alter an earlier detached publication, while a new compilation reflects the edit.
    assert.equal(session.database.submit("", { update: [largerModel] }).success, true);
    assert.equal(uncached.update(largerModel).success, true);
    const compiledLarger = view.model.compile("box-a");
    const freshLarger = uncached.model.compile("box-a");
    assert.ok(compiledLarger.success && freshLarger.success);
    assert.notEqual(compiledLarger.value.key, compiledA.value.key);
    assert.deepEqual(view.model.product(compiledA.value, { type: "restExtent" }), expectedExtent);
    const largerExtent = view.model.product(compiledLarger.value, { type: "restExtent" });
    const expectedLarger = uncached.model.product(freshLarger.value, { type: "restExtent" });
    assert.deepEqual(largerExtent, expectedLarger);
    assert.notDeepEqual(largerExtent, expectedExtent);

    // Tampering with publication.key refuses the publication.
    const tampered = { ...compiledA.value, key: compiledLarger.value.key };
    const rejectedTamper = view.model.product(tampered, { type: "restExtent" });
    assert.equal(rejectedTamper.success, false);
    assert.equal(rejectedTamper.errors[0]?.kind, "reference");

    // Closing the session makes publication reads return stale.
    session.database.close();
    const afterClose = view.model.product(compiledA.value, { type: "restExtent" });
    assert.equal(afterClose.success, false);
    assert.equal(afterClose.errors[0]?.kind, "stale");
  } finally {
    session.database.close();
    foreign.close();
    uncached.close();
  }
});

test("a computed product is shared by what it reads, whoever asks and whatever else changes", () => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "service" && event.name.endsWith(".restExtent")) work.push(event.name);
  } });
  const fresh = new AutoMovieCompiler({ capacity: 0 });
  const named = (id: string, align: "x" | "y"): IAutoMovieModelDeclaration => ({
    ...box(2), id, sites: [{ id: "pull", at: { part: "shape", align: { [align]: "max" } } }],
  });
  try {
    for (const source of [compiler, fresh]) assert.ok(source.replace([named("one", "x"), named("two", "x")]).success);
    const extent = (source: AutoMovieCompiler, id: string) => {
      const result = source.model.product(id, { type: "restExtent" });
      assert.ok(result.success);
      return result.value;
    };
    // Two names and a publication, one computation.
    assert.deepEqual(extent(compiler, "one"), extent(fresh, "one"));
    assert.deepEqual(extent(compiler, "two"), extent(fresh, "two"));
    const compiled = compiler.model.compile("two");
    assert.ok(compiled.success);
    assert.ok(compiler.model.product(compiled.value, { type: "restExtent" }).success);
    assert.equal(work.length, 1);
    // A moved site is read by no extent.
    for (const source of [compiler, fresh]) assert.ok(source.update(named("one", "y")).success);
    assert.deepEqual(extent(compiler, "one"), extent(fresh, "one"));
    assert.equal(work.length, 1);
  } finally {
    compiler.close();
    fresh.close();
  }
});

test("model.checkForm validates a compiled box against its geometric form expectation", () => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(box(2)).success);
    const checked = compiler.model.checkForm("box", {
      size: { x: { min: 1.9, max: 2.1 }, y: { min: 1.9, max: 2.1 }, z: { min: 2.9, max: 3.1 } },
      matches: ["box", "hull"],
    });
    if (!checked.success) assert.fail(JSON.stringify(checked.errors));
    assert.deepEqual(checked.value.findings, []);
    assert.deepEqual(checked.value.loose, []);

    const compiled = compiler.model.compile("box");
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    const viaPub = compiler.model.checkForm(compiled.value, {
      size: { x: { min: 1.9, max: 2.1 } },
      matches: ["box", "hull"],
    });
    if (!viaPub.success) assert.fail(JSON.stringify(viaPub.errors));
    assert.deepEqual(viaPub.value.findings, []);
  } finally {
    compiler.close();
  }
});
