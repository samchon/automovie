import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IAutoMovieCompilerExecution } from "../../session";
import { box } from "../test/box";
import { filmSequence } from "../test/filmSequence";
import { guard } from "../test/guard";
import { program } from "../test/program";
import { query } from "../test/query";
import { read } from "../test/read";
import type { IDatabase } from "./IDatabase";
import type { ISourcePin } from "./ISourcePin";
import { createDatabase } from "./createDatabase";

test("separate live inputs, distinct retained snapshots and transient request peaks", (): void => {
  const db: IDatabase = createDatabase({ capacity: 0 });
  db.submit("", [program("one")]);
  const prior: number = db.memory().inputs;
  db.submit("", { add: [program("two")] });
  const a: ISourcePin = db.pin("");
  const b: ISourcePin = db.pin("");
  assert.equal(db.memory().snapshots, 1);
  assert.equal(db.memory().pinned, 0);
  db.submit("", { update: [program("one", "new")] });
  assert.equal(db.memory().pinned, prior);
  a.release();
  assert.equal(db.memory().pinned, prior);
  b.release();
  assert.equal(db.memory().pinned, 0);
  const allocate: ReturnType<typeof query<Uint8Array>> = query(db, "large", () => new Uint8Array(8192));
  read(db, (ctx) => allocate(ctx, ""));
  assert.ok(db.memory().peak >= 8192);
  assert.equal(db.memory().retained, 0);
  read(db, () => 1);
  assert.equal(db.memory().peak, 0);
  db.close();
  assert.equal(db.memory().inputs, 0);
});

test("membership, optional fields, entry isolation and remove/recreate", (): void => {
  const executed: string[] = [];
  const db: IDatabase = createDatabase({ observe(event: IAutoMovieCompilerExecution): void {
    if (event.type === "execute") executed.push(event.name);
  } });
  const name: ReturnType<typeof query<string | undefined>> = query(db, "label", (context, id) => {
    const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieMotionDefinition> | undefined = context.member("program", id);
    if (!member) return "missing";
    const field: IAutoMovieCompilerQueryContext.IField<string | undefined> | undefined = member.field("name");
    return field ? field.value : "absent";
  });
  const run: IAutoMovieCompilerRequest["run"] = db.bind("entry", []);
  function value(): string | null | undefined {
    return run({}, (context) => ({ success: true, value: name(context, "a") })).value;
  }
  assert.equal(value(), "missing");
  db.submit("entry", [program("a")]);
  assert.equal(value(), "absent");
  db.submit("entry", { add: [program("b")] });
  assert.equal(value(), "absent");
  assert.deepEqual(executed, ["label", "label"]);
  db.submit("entry", { update: [{ ...program("a"), name: undefined }] });
  assert.equal(value(), undefined);
  const pin: ISourcePin = db.pin("entry");
  const prior: IAutoMovieCompilerRequest["run"] = db.bind(pin, []);
  db.submit("entry", { update: [program("a")] });
  assert.equal(value(), "absent");
  db.submit("entry", { remove: [program("a")] });
  db.submit("entry", { add: [program("a", "new")] });
  assert.equal(value(), "new");
  assert.equal(prior({}, (context) => ({ success: true, value: name(context, "a") })).value, undefined);
  assert.equal(read(db, (context) => name(context, "a")), "missing");
  pin.release();
  const after: ReturnType<typeof prior> = prior({}, () => assert.fail("released pin executed"));
  assert.ok(!after.success);
  assert.equal(after.errors[0].kind, "stale");
  assert.equal(value(), "new");
});

test("bound owners shadow the live source without advancing its revision", (): void => {
  const db: IDatabase = createDatabase();
  const local: IAutoMovieMotionDefinition & Record<"name", string> = { ...program("a"), name: "bound" };
  const call: ReturnType<IDatabase["bind"]> = db.bind("", [local]);
  const name: ReturnType<typeof query<string | undefined>> = query(db, "name", (ctx, id) => ctx.member("program", id)?.field("name")?.value);
  local.name = "mutated";
  const nested: IAutoMovieCompilerRequest["run"] = call.extend(program("other"));
  assert.equal(nested({}, (ctx) => ({ success: true, value: name(ctx, "a") })).value, "bound");
  assert.equal(call({}, (ctx) => ({ success: true, value: name(ctx, "a") })).value, "bound");
  assert.equal(db.snapshot("")!.revision, 0);
  assert.equal(db.store.memos.values().next().value!.changed, 0);
  assert.equal(call({ local }, (ctx) => ({ success: true, value: name(ctx, "a") })).value, "mutated");
  local.name = "changed";
  assert.equal(call({ local }, (ctx) => ({ success: true, value: name(ctx, "a") })).value, "changed");
  assert.equal(call({}, (ctx) => ({ success: true, value: name(ctx, "a") })).value, "bound");
  db.submit("", [program("a", "published")]);
  db.submit("", { add: [program("b", "sibling")] });
  assert.equal(call({}, (ctx) => ({ success: true, value: name(ctx, "b") })).value, "sibling");
  assert.equal(call({}, (ctx) => ({ success: true, value: name(ctx, "a") })).value, "bound");
  assert.equal(read(db, (ctx) => name(ctx, "a")), "published");
});

test("an expired pin refuses a first demand without repopulating the closed database", (): void => {
  const db: IDatabase = createDatabase();
  const pin: ISourcePin = db.pin("");
  db.close();
  const call: ReturnType<typeof query<number>> = query(db, "late", () => assert.fail("closed query executed"));
  const result: ReturnType<IAutoMovieCompilerRequest["run"]> =
    db.bind(pin, [])({}, (ctx) => ({ success: true, value: call(ctx, "") }));
  assert.ok(!result.success);
  assert.equal(result.errors[0].kind, "stale");
  assert.equal(db.store.queries.size, 0);
  pin.release();
});

test("share performer and prop ids only inside one performance, including inline requests", (): void => {
  const db: IDatabase = createDatabase();
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const performance: IAutoMovieMotionPerformance = {
    type: "performance", id: "stage", location: program("stage").location,
    performers: [{
      id: "item", location: { file: "actor.ts", line: 2, column: 1 },
      source: { type: "spawn", subject: box(), frame }, actions: [],
    }],
    props: [{ id: "item", location: { file: "prop.ts", line: 3, column: 1 }, frame, points: {} }],
  };
  assert.ok(db.submit("", [
    { ...performance, props: [] }, { ...performance, id: "other", performers: [] },
  ]).success);
  const run: IAutoMovieCompilerRequest["run"] = db.bind("", []);
  const rejected: ReturnType<typeof run>[] = [
    db.submit("", { update: [performance] }),
    run({ local: performance }, () => assert.fail("inline collision executed")),
    db.bind("", [performance])({}, () => assert.fail("bound collision executed")),
  ];
  for (const result of rejected) {
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0].kind, "duplicate");
    assert.deepEqual(result.errors[0].segments.slice(-3), ["props", 0, "id"]);
    assert.deepEqual(result.errors[0].sources.map((source) => source.file), ["actor.ts", "prop.ts"]);
  }
  assert.equal(db.snapshot("")!.revision, 1);
});

test("isolate an exposure edit from the model and program nested under a play", (): void => {
  const calls: string[] = [];
  const db: IDatabase = createDatabase({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "execute") calls.push(event.name);
    },
  });
  const play: readonly IAutoMovieCompilerOwner[] = [{ type: "sequence", id: "film" }, { type: "play", id: "play" }];
  const actor: readonly IAutoMovieCompilerOwner[] = [
    ...play, { type: "shot", id: "fixed" }, { type: "scene", id: "stage" },
    { type: "performance", id: "still" }, { type: "performer", id: "ball" },
  ];
  const body: ReturnType<typeof query<string | undefined>> = query(db, "body", (ctx, id) =>
    ctx.member("model", id, actor)?.child("parts")?.child(0)?.child("id")?.value);
  const motion: ReturnType<typeof query<string | undefined>> = query(db, "motion", (ctx, id) =>
    ctx.member("program", id, [...actor, { type: "action", id: "rest" }])?.child("outputs")?.child(0)?.value);
  const gain: ReturnType<typeof query<number | undefined>> = query(db, "gain", (ctx, id) =>
    ctx.member("shot", id, play)?.child("exposure")?.child("iso")?.value);
  for (const iso of [100, 200]) {
    assert.ok(db.submit("", [filmSequence(iso, 0)]).success);
    assert.equal(read(db, (ctx) => body(ctx, "sphere")), "root");
    assert.equal(read(db, (ctx) => motion(ctx, "hold")), "pose");
    assert.equal(read(db, (ctx) => gain(ctx, "fixed")), iso);
    assert.equal(read(db, (ctx) => ctx.member("model", "sphere")), undefined);
  }
  assert.deepEqual(calls, ["body", "motion", "gain", "gain"]);
});

test("only mutually exclusive part options may share an id", (): void => {
  const db = createDatabase();
  const model = box();
  const part = model.parts[0];
  const small = { ...part, when: { axis: "size", option: "small" } };
  const large = { ...part, when: { axis: "size", option: "large" } };
  const blue = { ...part, when: { axis: "color", option: "blue" } };
  assert.ok(db.submit("", [{ ...model, parts: [small, large] }]).success);
  for (const parts of [[small, large, large], [small, blue], [part, large], [small, part]]) {
    const result = db.submit("", [{ ...model, parts }]);
    assert.ok(!result.success);
    assert.equal(result.errors[0].kind, "duplicate");
  }
});

test("named projections survive reordering while ordinal projections follow the new slot", (): void => {
  const db: IDatabase = createDatabase();
  const model: IAutoMovieModelDeclaration = box();
  const first: IAutoMovieModelDeclaration["parts"][number] = { ...model.parts[0], color: "#112233" };
  const second: typeof first = { ...first, id: "second", color: "#445566" };
  let named: number = 0;
  let ordinal: number = 0;
  const byName: ReturnType<typeof query<string | undefined>> = query(db, "byName", (ctx, id) => {
    ++named;
    const color: IAutoMovieCompilerQueryContext.IField<string | undefined> | undefined =
      ctx.member("model", id)?.child("parts")?.named("shape")?.child("color");
    const value: string | undefined = color?.value;
    for (let i: number = 0; i < 32; ++i) assert.equal(color?.value, value);
    return value;
  });
  const byIndex: ReturnType<typeof query<string | undefined>> = query(db, "byIndex", (ctx, id) => {
    ++ordinal;
    return ctx.member("model", id)?.child("parts")?.child(0)?.child("color")?.value;
  });
  for (const parts of [[first, second], [second, first], [second], [first]]) {
    assert.ok(db.submit("", [{ ...model, parts }]).success);
    assert.equal(read(db, (ctx) => byName(ctx, model.id)), parts.includes(first) ? first.color : undefined);
    assert.equal(read(db, (ctx) => byIndex(ctx, model.id)), parts[0].color);
  }
  assert.equal(named, 3);
  assert.equal(ordinal, 3);
  // Verification visits the model, its parts, the selected part and its color once each.
  for (const memo of db.store.memos.values()) assert.equal(memo.reads.length, 4);
  const recolored: typeof first = { ...first, color: "#abcdef" };
  assert.ok(db.submit("", [{ ...model, parts: [recolored] }]).success);
  assert.equal(read(db, (ctx) => byName(ctx, model.id)), recolored.color);
  assert.equal(named, 4);
});

test("verify in order, backdate equal output and propagate decreased durability", (): void => {
  const events: string[] = [];
  const db: IDatabase = createDatabase({ observe(e: IAutoMovieCompilerExecution): void {
    if (e.type === "execute") events.push(e.name);
  } });
  const env: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "set", seed: 1, entries: [], location: program("set").location,
  };
  db.submit("", [env, program("a", "1")]);
  const number: ReturnType<typeof query<number>> = query(db, "number", (context, id) => Number(context.member("program", id)?.field("name")?.value));
  const selected: ReturnType<typeof query<number>> = query(db, "choose", (context, id) => {
    const seed: number | undefined = context.member("environment", "set")?.field("seed")?.value;
    return seed ? seed % 2 : number(context, id);
  });
  const parent: ReturnType<typeof query<number>> = query(db, "parent", (context, id) => 2 * selected(context, id));
  function result(): number {
    return read(db, (context) => parent(context, "a"));
  }
  assert.equal(result(), 2);
  db.submit("", { update: [program("a", "01")] });
  assert.equal(result(), 2);
  assert.deepEqual(events.splice(0), ["parent", "choose"]);
  db.submit("", { update: [{ ...env, seed: 3 }] });
  assert.equal(result(), 2);
  assert.deepEqual(events.splice(0), ["choose"]);
  db.submit("", { update: [{ ...env, seed: 0 }] });
  assert.equal(result(), 2);
  assert.deepEqual(events.splice(0), ["choose", "number", "parent"]);
  db.submit("", { update: [program("a", "4")] });
  assert.equal(result(), 8);
  assert.deepEqual(events.splice(0), ["number", "choose", "parent"]);
  db.submit("", { update: [env, program("a", "7")] });
  assert.equal(result(), 2);
  assert.deepEqual(events, ["choose", "parent"]);
});

test("verify a shared dependency once across all branches of an edit", (): void => {
  const db = createDatabase();
  const leaf = query(db, "leaf", (ctx, id) => Number(ctx.member("program", id)?.field("name")?.value));
  const branch = query(db, "branch", (ctx, id) => leaf(ctx, "x") + Number(id));
  const sum = query(db, "sum", (ctx) => {
    let total = 0;
    for (let i = 0; i < 32; ++i) total += branch(ctx, String(i));
    return total;
  });
  assert.ok(db.submit("", [program("x", "3")]).success);
  assert.equal(read(db, (ctx) => sum(ctx, "")), 592);
  assert.ok(db.submit("", { add: [program("other")] }).success);
  const lookups = vi.spyOn(db.store.queries, "get");
  assert.equal(read(db, (ctx) => sum(ctx, "")), 592);
  assert.equal(lookups.mock.calls.filter(([name]) => name === "leaf").length, 1);
  lookups.mockRestore();
  assert.ok(db.submit("", { update: [program("x", "6")] }).success);
  assert.equal(read(db, (ctx) => sum(ctx, "")), 688);
  db.close();
});

test("an edit verifies only the dependencies that can change a derived answer", (): void => {
  const verified: string[] = [];
  const executed: string[] = [];
  const db = createDatabase({ observe(event) {
    if (event.type === "verify") verified.push(event.name);
    if (event.type === "execute") executed.push(event.name);
  } });
  const constant = query(db, "constant", (_ctx, id) => Number(id));
  const sum = query(db, "sum", (ctx, id) => {
    let total = 0;
    for (let i = 1; i <= 32; ++i) total += constant(ctx, String(i));
    return total + Number(ctx.member("program", id)?.field("name")?.value);
  });
  assert.ok(db.submit("", [program("x", "3")]).success);
  assert.equal(read(db, (ctx) => sum(ctx, "x")), 531);
  assert.equal(executed.splice(0).length, 33);
  assert.ok(db.submit("", { add: [program("other")] }).success);
  assert.equal(read(db, (ctx) => sum(ctx, "x")), 531);
  assert.deepEqual(executed, []);
  assert.ok(db.submit("", { update: [program("x", "6")] }).success);
  assert.equal(read(db, (ctx) => sum(ctx, "x")), 534);
  assert.deepEqual(executed, ["sum"]);
  const edges = [...db.store.memos.values()].reduce((n, memo) => n + memo.references, 0);
  assert.deepEqual({ edges, visits: verified.length }, { edges: 0, visits: 2 });
  db.close();
});

test("deduplicate repeated child query reads while preserving invalidation order", (): void => {
  const executed: string[] = [];
  const db: IDatabase = createDatabase({ observe(event: IAutoMovieCompilerExecution): void {
    if (event.type === "execute") executed.push(event.name);
  } });
  const leaf: ReturnType<typeof query<string>> = query(db, "leaf", (ctx, id) =>
    ctx.member("program", id)?.field("name")?.value ?? "");
  const repeat: ReturnType<typeof query<number>> = query(db, "repeat", (ctx, id) => {
    let total: number = 0;
    for (let i: number = 0; i < 32; ++i) total += leaf(ctx, id).length;
    return total;
  });
  try {
    assert.ok(db.submit("", [program("a", "hi")]).success);
    assert.equal(read(db, (ctx) => repeat(ctx, "a")), 64);
    const repeatMemo = [...db.store.memos.values()].find((memo) => memo.name === "repeat")!;
    const leafMemo = [...db.store.memos.values()].find((memo) => memo.name === "leaf")!;
    assert.equal(repeatMemo.reads.length, 1);
    assert.equal(leafMemo.references, 1);
    assert.deepEqual(executed.splice(0), ["repeat", "leaf"]);

    assert.ok(db.submit("", { add: [program("other")] }).success);
    assert.equal(read(db, (ctx) => repeat(ctx, "a")), 64);
    assert.deepEqual(executed, []);

    assert.ok(db.submit("", { update: [program("a", "hey")] }).success);
    assert.equal(read(db, (ctx) => repeat(ctx, "a")), 96);
    assert.deepEqual(executed.splice(0), ["leaf", "repeat"]);
    const updatedLeaf = [...db.store.memos.values()].find((memo) => memo.name === "leaf")!;
    assert.equal(updatedLeaf.references, 1);
  } finally {
    db.close();
  }
});

test("switching equal sources replaces dependencies without rebuilding the consumer", (): void => {
  const executions: string[] = [];
  const db: IDatabase = createDatabase({ observe(event: IAutoMovieCompilerExecution): void {
    if (event.type === "execute") executions.push(event.name);
  } });
  db.submit("", [program("selector", "left"), program("left", "red"), program("right", "red")]);
  const selected = query<string>(db, "selected", (context, id) => {
    const target = context.member("program", id)!.field("name")!.value!;
    return context.member("program", target)!.field("name")!.value!;
  });
  const label = query<string>(db, "label", (context, id) => selected(context, id).toUpperCase());
  function check(expected: string, work: string[]): void {
    assert.equal(read(db, (context) => label(context, "selector")), expected);
    assert.deepEqual(executions.splice(0), work);
  }
  check("RED", ["label", "selected"]);
  db.submit("", { update: [program("selector", "right")] });
  check("RED", ["selected"]);
  db.submit("", { update: [program("left", "green")] });
  check("RED", []);
  db.submit("", { update: [program("right", "blue")] });
  check("BLUE", ["selected", "label"]);
  check("BLUE", []);
  db.close();
});

test("a new lexical binding invalidates nearer misses independently of unrelated siblings", (): void => {
  const db: IDatabase = createDatabase();
  const outer: IAutoMovieMotionDefinition = program("inner", "parent");
  const local: IAutoMovieMotionDefinition = program("inner", "local");
  const root: IAutoMovieMotionDefinition = program("outer");
  const lookup: ReturnType<typeof query<string | undefined>> = query(db, "resolve", (context, id) =>
    (context.member("program", id, [root, {type: "call", id: "use"}])
      ?? context.member("program", id))?.field("name")?.value);
  const nested: IAutoMovieMotionDefinition = { ...root, commands: [
    { type: "call", id: "use", location: root.location, definition: local, bindings: [] },
  ] };
  for (const node of [root, nested, root]) {
    db.submit("", [node, outer]);
    assert.equal(read(db, (context) => lookup(context, "inner")), node === root ? "parent" : "local");
  }
});

test("guards compare incremental, fresh, scoped and uncached results and count services", (): void => {
  const rows: IAutoMovieMotionDefinition[][] = [[program("a", "A")], [program("a", "A"), program("b", "B")]];
  guard<string[]>(rows, (db) => {
    const label: ReturnType<typeof query<string>> = query(db, "name", (ctx, id) => ctx.service("copy", String, ctx.member("program", id)?.field("name")?.value));
    return (scope) => read(db, (ctx) => scope === "whole"
      ? ctx.index("program").map((item) => label(ctx, item.id)) : [label(ctx, "a")]);
  }, (whole) => whole.slice(0, 1), ["copy", "copy"]);
  let counter: number = 0;
  assert.throws(() => guard<number>(rows, (db) => {
    const unstable: ReturnType<typeof query<number>> = query(db, "unstable", () => ++counter);
    return () => read(db, (ctx) => unstable(ctx, ""));
  }, (n) => n, []), /non-deterministic/);
  assert.throws(() => guard<number>(rows, (db) => {
    const hidden: ReturnType<typeof query<number>> = query(db, "hidden", () => db.snapshot("")!.roots.size);
    return () => read(db, (ctx) => hidden(ctx, ""));
  }, (n) => n, []), /incremental/);
});

test("iterate map keys canonically in operations, published values and equivalent hits", (): void => {
  const db: IDatabase = createDatabase();
  let executions: number = 0;
  const call: ReturnType<typeof db.register<Map<number, string>, readonly Map<number, string>[], never, "content">> =
    db.register<Map<number, string>, readonly Map<number, string>[], never, "content">({
      keying: "content", name: "map",
      execute(_ctx, key) {
        ++executions;
        assert.deepEqual([...key.input.keys()], [2, 10]);
        return { success: true, value: [new Map([...key.input].reverse())] };
      },
    });
  const input: Map<number, string> = new Map([[10, "ten"], [2, "two"]]);
  for (const map of [input, new Map([...input].reverse())]) {
    const result: ReturnType<typeof call> = read(db, (ctx) => call(ctx, { type: "content", input: map }));
    assert.ok(result.success);
    assert.deepEqual([...result.value[0].keys()], [2, 10]);
    result.value[0].clear();
  }
  assert.equal(executions, 1);
  assert.deepEqual([...input.keys()], [10, 2]);
});

test("placement keys distinguish owners, calls and repeat ordinals", (): void => {
  const db: IDatabase = createDatabase();
  let executions: number = 0;
  const fetch: ReturnType<typeof db.register<string, string, never, "occurrence">> =
    db.register<string, string, never, "occurrence">({
      name: "place", keying: "occurrence",
      execute(_ctx, key) {
        ++executions;
        return { success: true, value: key.input };
      },
    });
  for (const owner of ["left", "right"])
    for (const call of ["a", "b"])
      for (const iteration of [0, 1, 1])
        assert.equal(read(db, (ctx) => fetch(ctx, {
          type: "occurrence", input: "same",
          occurrence: { owners: [{ type: "shot", id: owner }], calls: [call], iterations: [iteration] },
        })).value, "same");
  assert.equal(executions, 8);
  assert.equal(db.store.interned.size, 1);
});

test("untracked reads cannot be reused by parents across requests", (): void => {
  const db: IDatabase = createDatabase();
  let serial: number = 0;
  const live: ReturnType<typeof query<number>> = query(db, "live", (ctx) => {
    ctx.untracked();
    return ++serial;
  });
  const pair: ReturnType<typeof query<number[]>> = query(db, "pair", (ctx) => [live(ctx, ""), live(ctx, "")]);
  assert.deepEqual(read(db, (ctx) => pair(ctx, "")), [1, 1]);
  assert.deepEqual(read(db, (ctx) => pair(ctx, "")), [2, 2]);
  assert.equal(db.store.bytes, 0);
});

test("foreign contexts, expired projections, escaped handles, writes, cycles and name collisions throw", (): void => {
  const db: IDatabase = createDatabase();
  const other: IDatabase = createDatabase();
  db.submit("", [program("x")]);
  let count: number = 0;
  const definition: IAutoMovieCompilerRegistry.IDefinition<string, number, never, "content"> = {
    name: "guarded", keying: "content", execute: () => ({ success: true, value: ++count }),
  };
  const fetch: ReturnType<typeof db.register<string, number, never, "content">> = db.register(definition);
  db.register(definition);
  assert.throws(() => db.register({ ...definition }), /Duplicate/);
  function access(ctx: IAutoMovieCompilerQueryContext): void {
    fetch(ctx, { type: "content", input: "test" });
  }
  assert.throws(() => read(other, access), /Foreign/);
  let later: () => void = () => assert.fail();
  let expired: () => void = () => assert.fail();
  read(db, (ctx) => {
    const field: IAutoMovieCompilerQueryContext.IField<IAutoMovieMotionDefinition["commands"]> = ctx.member("program", "x")!.field("commands")!;
    later = (): void => access(ctx);
    expired = (): void => { void field.value; };
  });
  assert.throws(later, /expired/);
  assert.throws(expired, /Expired/);
  assert.equal(count, 0);
  const leak: ReturnType<typeof query<object>> = query(db, "leak", (ctx) => ({ nested: [ctx.member("program", "x")] }));
  assert.throws(() => read(db, (ctx) => leak(ctx, "")), /handle/);
  const write: ReturnType<typeof query<ReturnType<IDatabase["submit"]>>> = query(db, "write", () => db.submit("", []));
  assert.throws(() => read(db, (ctx) => write(ctx, "")), /transaction/);
  const loop: (ctx: IAutoMovieCompilerQueryContext, id: string) => number =
    query<number>(db, "loop", (ctx, id) => loop(ctx, id));
  assert.throws(() => read(db, (ctx) => loop(ctx, "")), /loop -> loop/);
  read(db, access);
  assert.equal(count, 1);
});

test("re-entrant read-only run records cross-query dependencies and opaque queries track invalidation and eviction", (): void => {
  const db: IDatabase = createDatabase({ capacity: 1_000_000 });
  try {
    assert.ok(db.submit("", [program("a", "first"), program("b", "other")]).success);
    const binding = db.bind("", []);
    let innerCalls = 0;
    let opaqueCalls = 0;
    const inner = query(db, "inner", (ctx, id) => {
      ++innerCalls;
      return ctx.member("program", id)?.field("name")?.value ?? "";
    });
    const compiled = db.register<string, { readonly read: () => string }, never, "content">({
      name: "compiledHandle",
      keying: "content",
      opaque: true,
      execute(_ctx, { input }) {
        ++opaqueCalls;
        const nested = binding({}, (nestedCtx) => ({ success: true as const, value: inner(nestedCtx, input) }));
        assert.ok(nested.success);
        const label = nested.value;
        return { success: true, value: { read: () => `handle:${label}` } };
      },
    });
    const fetch = (id: string): string => {
      const result = binding({}, (ctx) => compiled(ctx, { type: "content", input: id }));
      assert.ok(result.success);
      return result.value.read();
    };
    assert.equal(fetch("a"), "handle:first");
    assert.equal(fetch("a"), "handle:first");
    assert.deepEqual({ innerCalls, opaqueCalls }, { innerCalls: 1, opaqueCalls: 1 });
    // Editing unrelated declaration must not re-run inner or opaque query.
    assert.ok(db.submit("", { update: [program("b", "changed")] }).success);
    assert.equal(fetch("a"), "handle:first");
    assert.deepEqual({ innerCalls, opaqueCalls }, { innerCalls: 1, opaqueCalls: 1 });
    // Editing the read declaration re-runs both inner and opaque query via recorded dependency edge.
    assert.ok(db.submit("", { update: [program("a", "second")] }).success);
    assert.equal(fetch("a"), "handle:second");
    assert.deepEqual({ innerCalls, opaqueCalls }, { innerCalls: 2, opaqueCalls: 2 });
  } finally {
    db.close();
  }
});

test("context.specify pre-populates independent child memos with backdating", (): void => {
  const db: IDatabase = createDatabase();
  let childExecutions = 0;
  let consumerExecutions = 0;
  try {
    assert.ok(db.submit("", [program("pair", "left:right")]).success);
    const child = db.register<string, string, never, "content">({
      name: "specified.part",
      keying: "content",
      execute() {
        ++childExecutions;
        return { success: true, value: "fallback" };
      },
    });
    const parse = db.register<string, boolean, never, "content">({
      name: "specified.parse",
      keying: "content",
      execute(ctx, { input }) {
        const raw = ctx.member("program", input)?.field("name")?.value ?? "";
        const [left = "", right = ""] = raw.split(":");
        ctx.specify!("specified.part", `${input}:left`, { success: true, value: left });
        ctx.specify!("specified.part", `${input}:right`, { success: true, value: right });
        return { success: true, value: true };
      },
    });
    const consumeLeft = db.register<string, string, never, "content">({
      name: "specified.consumeLeft",
      keying: "content",
      execute(ctx, { input }) {
        ++consumerExecutions;
        parse(ctx, { type: "content", input });
        const part = child(ctx, { type: "content", input: `${input}:left` });
        return part.success ? { success: true, value: part.value.toUpperCase() } : part;
      },
    });
    assert.equal(read(db, (ctx) => consumeLeft(ctx, { type: "content", input: "pair" }).value), "LEFT");
    assert.equal(read(db, (ctx) => child(ctx, { type: "content", input: "pair:right" }).value), "right");
    assert.deepEqual({ childExecutions, consumerExecutions }, { childExecutions: 0, consumerExecutions: 1 });

    // Edit ONLY the right half: parse re-runs and specifies both halves,
    // left backdates unchanged so childExecutions stays 0 and right updates cleanly!
    assert.ok(db.submit("", { update: [program("pair", "left:updated")] }).success);
    assert.equal(read(db, (ctx) => parse(ctx, { type: "content", input: "pair" }).value), true);
    assert.equal(read(db, (ctx) => child(ctx, { type: "content", input: "pair:right" }).value), "updated");
    assert.equal(read(db, (ctx) => child(ctx, { type: "content", input: "pair:left" }).value), "left");
    assert.equal(childExecutions, 0);
  } finally {
    db.close();
  }
});

test("opt-in cycle queries converge to a fixpoint, track flattened dependencies and refuse non-convergence", (): void => {
  const db: IDatabase = createDatabase();
  try {
    assert.ok(db.submit("", [program("limit", "3"), program("other", "v1")]).success);
    let headRuns = 0;
    const stepA: ReturnType<typeof db.register<string, number, string, "content">> = db.register<string, number, string, "content">({
      name: "cycle.a",
      keying: "content",
      cycle: {
        initial: () => ({ success: true, value: 0 }),
        maxIterations: 16,
      },
      execute(ctx, { input }) {
        ++headRuns;
        const cap = Number(ctx.member("program", input)?.field("name")?.value ?? "0");
        const b = stepB(ctx, { type: "content", input });
        if (!b.success) return b;
        return { success: true, value: Math.min(cap, b.value + 1) };
      },
    });
    const stepB: ReturnType<typeof db.register<string, number, string, "content">> = db.register<string, number, string, "content">({
      name: "cycle.b",
      keying: "content",
      execute(ctx, { input }) {
        const a = stepA(ctx, { type: "content", input });
        return a.success ? { success: true, value: a.value } : a;
      },
    });
    const first = read(db, (ctx) => stepA(ctx, { type: "content", input: "limit" }));
    assert.ok(first.success && first.value === 3);
    const runsAfterFirst = headRuns;
    // Repeated read & unrelated edit reuse converged memo with 0 executions.
    assert.ok(db.submit("", { update: [program("other", "v2")] }).success);
    const second = read(db, (ctx) => stepA(ctx, { type: "content", input: "limit" }));
    assert.ok(second.success && second.value === 3);
    assert.equal(headRuns, runsAfterFirst);
    // Editing the input observed inside the cycle invalidates and converges to new fixpoint.
    assert.ok(db.submit("", { update: [program("limit", "5")] }).success);
    const third = read(db, (ctx) => stepA(ctx, { type: "content", input: "limit" }));
    assert.ok(third.success && third.value === 5);

    // Non-converging opt-in cycle refuses cleanly with G2 termination="exhausted" and witness.
    const diverge: ReturnType<typeof db.register<string, number, string, "content">> = db.register<string, number, string, "content">({
      name: "cycle.diverge",
      keying: "content",
      cycle: {
        initial: () => ({ success: true, value: 0 }),
        maxIterations: 4,
      },
      execute(ctx, { input }) {
        const prev = diverge(ctx, { type: "content", input });
        return prev.success ? { success: true, value: prev.value + 1 } : prev;
      },
    });
    const exhausted = db.bind("", [])({}, (ctx) => diverge(ctx, { type: "content", input: "x" }));
    assert.ok(!exhausted.success);
    assert.equal(exhausted.errors[0]!.kind, "cycle");
    assert.equal(exhausted.errors[0]!.termination, "exhausted");
    assert.equal(exhausted.errors[0]!.witness?.bound, 4);
  } finally {
    db.close();
  }
});

test("primitive, long-string and interned query inputs stay collision-free and reject non-data keys", (): void => {
  const db: IDatabase = createDatabase();
  try {
    let calls = 0;
    const probe = db.register<unknown, number, never, "content">({
      name: "key.probe",
      keying: "content",
      execute: () => ({ success: true, value: ++calls }),
    });
    const longText = "x".repeat(200);
    const inputs: unknown[] = [
      undefined, null, false, true, 0, -0, NaN, Infinity, -Infinity, 42,
      "", "0", "u", "b:1", "n:0", "s:abc", "o:sha256:00", 0n, 42n,
      longText, { id: 1 }, ["a"],
    ];
    const seen = new Set<number>();
    for (const input of inputs) {
      const first = read(db, (ctx) => probe(ctx, { type: "content", input }));
      const second = read(db, (ctx) => probe(ctx, { type: "content", input }));
      assert.ok(first.success && second.success);
      assert.equal(second.value, first.value);
      seen.add(first.value);
    }
    assert.equal(seen.size, inputs.length);
    assert.equal(calls, inputs.length);
    // Explicit intern key colliding with a primitive tag string must not collide with that string.
    const interned = read(db, (ctx) => {
      assert.ok(ctx.intern);
      const token = ctx.intern("s:abc", { label: "interned" });
      return probe(ctx, { type: "content", input: token });
    });
    assert.ok(interned.success);
    assert.equal(seen.has(interned.value), false);
    assert.throws(() => read(db, (ctx) => probe(ctx, { type: "content", input: () => 1 })), /function or symbol/);
    assert.throws(() => read(db, (ctx) => probe(ctx, { type: "content", input: Symbol("k") })), /function or symbol/);
  } finally {
    db.close();
  }
});
