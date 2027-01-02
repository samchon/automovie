import { readEveryOrder } from "@automovie/config";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSharedStore,
  IAutoMovieDeclaration,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelDeclaration,
  IAutoMovieResult,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerExecution } from "../../session";
import { box } from "../test/box";
import { createStorage } from "../test/createStorage";
import { play } from "../test/play";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { shot } from "../test/shot";
import { stillFilm } from "../test/stillFilm";
import type { IDatabase } from "./IDatabase";
import type { IRecord } from "./IRecord";
import type { ISourcePin } from "./ISourcePin";
import { createDatabase } from "./createDatabase";
import { forgetOwners } from "./forgetOwners";
import { indexOwners } from "./indexOwners";
import type { DeclarationKinds } from "./inputs/DeclarationKinds";
import type { IDeclarationKind } from "./inputs/IDeclarationKind";
import { collectionKey } from "./inputs/collectionKey";
import { keepOwned } from "./keepOwned";
import { keepReached } from "./keepReached";
import { keepResult } from "./keepResult";
import { scopeHolds } from "./scopeHolds";

test.each([0, 1, Infinity])("a refused mutable edit targets the original name and leaves its pins intact at %s bytes", (capacity) => {
  const db = createDatabase({ capacity });
  try {
    const target = sequence("target", "A");
    const other = sequence("other", "B");
    assert.ok(db.submit("", [target, other]).success);
    const label = query(db, "mutable.label", nameOf);
    const ask = (source: string | ISourcePin, id = "target") => {
      const view = db.bind(source, []);
      return view.trace(() => view<string, never, string>({}, (context) => ({
        success: true, value: label(context, id)!,
      })));
    };
    const accepted = ask("");
    const sibling = ask("", "other");
    assert.deepEqual(accepted.value, { success: true, value: "A" });
    assert.ok(accepted.dependency.complete);
    const before = db.pin("");
    try {
      const reads = { update: 0, item: 0, type: 0, id: 0 };
      const bad = {
        ...target,
        get type() { ++reads.type; return "sequence" as const; },
        get id() { return ++reads.id === 1 ? "target" : "other"; },
        extra: Symbol("bad"),
      };
      const items = [target];
      Object.defineProperty(items, 0, {
        get: () => ++reads.item === 1 ? bad : other,
      });
      const failed = db.submit("", {
        get update() { return ++reads.update === 1 ? items : [other]; },
      });
      assert.ok(!failed.success);
      assert.deepEqual(reads, { update: 1, item: 1, type: 1, id: 1 });
      assert.deepEqual(failed.errors.map(({ kind, segments }) => [kind, segments]),
        [["unsupported", ["update", 0, "extra"]]]);
      const refusal = {
        value: { success: false, value: "A", errors: structuredClone(failed.errors) },
        dependency: { complete: false, digest: null },
      };
      const after = db.pin("");
      try {
        Object.assign(failed.errors[0], { reason: "changed by caller" });
        assert.deepEqual(ask(""), refusal);
        assert.deepEqual(ask("", "other"), sibling);
        assert.deepEqual(ask(before), accepted);
        assert.deepEqual(ask(after), refusal);
        const repair = { ...target, name: "C" };
        assert.ok(db.submit("", { update: [repair] }).success);
        repair.name = "D";
        const repaired = ask("");
        assert.deepEqual(repaired.value, { success: true, value: "C" });
        assert.ok(repaired.dependency.complete);
        assert.notEqual(repaired.dependency.digest, accepted.dependency.digest);
        assert.deepEqual(ask(after), refusal);
        assert.deepEqual(ask(before), accepted);
        assert.ok(db.submit("", { update: [target] }).success);
        assert.deepEqual(ask(""), accepted);
        assert.deepEqual(ask("", "other"), sibling);
      } finally {
        after.release();
      }
    } finally {
      before.release();
    }
    assert.equal(db.memory().snapshots, 0);
    if (capacity < 2) assert.equal(db.memory().retained, 0);
  } finally {
    db.close();
  }
});

test("an inline finding keeps the admitted name through comparison, snapshot and publication", () => {
  const db = createDatabase();
  try {
    const location = { file: "a.ts", line: 2, column: 3 };
    const a = sequence("a", "A", location);
    const b = sequence("b", "B", { ...location, file: "b.ts" });
    assert.ok(db.submit("", [a, b]).success);
    const view = db.bind("", []);
    for (const name of ["A", "edited", "edited", "A"]) {
      let sites = 0;
      let ids = 0;
      let types = 0;
      const local = {
        ...a, name,
        get id() { return ++ids === 1 ? "a" : "b"; },
        get type() { ++types; return "sequence" as const; },
      };
      const result = view({ get local() { return ++sites === 1 ? local : b; } }, (context) => ({
        success: true,
        value: [nameOf(context, "a"), nameOf(context, "b")],
        warnings: [{
          domain: "compiler", producer: "inline", kind: "range", severity: "warning",
          path: "", segments: ["name"], sources: [], iterations: [], value: null,
          expected: "A title", reason: "Check the title", fix: "Review it",
        }],
      }));
      assert.ok(result.success);
      assert.deepEqual(result.value, [name, "B"]);
      assert.deepEqual(result.warnings?.map((row) => [row.value, row.sources]), [[name, [location]]]);
      assert.deepEqual([sites, ids, types], [1, 1, 1]);
      assert.equal(read(db, (context) => nameOf(context, "a")), "A");
    }
  } finally {
    db.close();
  }
});

const observation = "Stop at maximum durability and skip unused record lookups and observation data";

test.each([0, 1, 2, 8, 16])(observation + " for %i units", (count) => {
  const db = createDatabase();
  try {
    const ids = Array.from({ length: count }, (_, i) => String(i));
    const label = db.register<string, string, never>({
      name: "label", identity: (id) => id,
      execute: (context, { input }) => ({ success: true, value: nameOf(context, input) ?? "missing" }),
    });
    const plain = query(db, "constant", (_, id) => id);
    const gets: string[] = [];
    const { records } = db.store;
    const get = records.get.bind(records);
    Object.defineProperty(records, "get", { value(key: string) { gets.push(key); return get(key); } });
    const ask = (context: IAutoMovieCompilerQueryContext) => ids.map((input) => label(context, { input }).value);
    const rows = (prefix: string) => ids.map((id) => sequence(id, prefix + id));
    const expected = (prefix: string) => ids.map((id) => prefix + id);
    assert.ok(db.submit("", rows("a")).success);
    assert.deepEqual(read(db, ask), expected("a"));
    const cold = gets.filter((key) => key.startsWith("5:label|0:")).length;
    let enumerated = 0;
    for (const record of records.values())
      Object.defineProperty(record, "unused", { enumerable: true, get() { return ++enumerated; } });
    assert.ok(db.submit("", rows("b")).success);
    assert.deepEqual(read(db, ask), expected("b"));
    const edited = enumerated;
    const shadow = db.bind("", rows("c"));
    assert.deepEqual(shadow({}, (context) => ({ success: true, value: ask(context) })).value, expected("c"));
    assert.ok(db.submit("", rows("a")).success);
    assert.deepEqual(read(db, ask), expected("a"));
    assert.deepEqual(shadow({}, (context) => ({ success: true, value: ask(context) })).value, expected("c"));
    assert.equal(read(db, (context) => plain(context, "once")), "once");
    gets.length = 0;
    assert.equal(shadow({}, (context) => ({ success: true, value: plain(context, "once") })).value, "once");
    assert.deepEqual(gets.map((key) => key.startsWith("8:constant|0:")), [true]);
    let revisions = 0;
    const forest = db.snapshot("")!;
    const revision = forest.revision;
    Object.defineProperty(forest, "revision", { get() { ++revisions; return revision; } });
    const run = db.bind("", []);
    for (const id of ids) assert.equal(run.observe!("outside", () => id), id);
    const outside = revisions;
    const expired = read(db, (context) => {
      const start = revisions;
      for (const id of ids) assert.equal(context.observe!("inside", () => id), id);
      return { observe: context.observe!, reads: revisions - start };
    });
    assert.throws(() => expired.observe("later", () => 1), /Expired compiler context/);
    assert.deepEqual({ cold, edited, outside, inside: expired.reads }, { cold: 0, edited: 0, outside: 0, inside: 0 });
  } finally {
    db.close();
  }
});

test(observation + " with an observer that closes or refuses work", () => {
  const events: (IAutoMovieCompilerExecution | string)[] = [];
  const db = createDatabase({
    observe(event, complete) {
      events.push(event);
      if (event.name === "refused") throw new Error("not started");
      complete!(() => events.push(event.name + " closed"));
    },
  });
  try {
    assert.ok(db.submit("book", [sequence("one")]).success);
    const run = db.bind("book", []);
    const label = db.register<string, string, never>({
      name: "label", identity: (id) => id,
      execute: (context, { input }) => ({ success: true, value: context.observe!("inner", () => input) }),
    });
    assert.equal(run({}, (context) => label(context, { input: "one" })).value, "one");
    assert.throws(() => run.observe!("outer", () => { throw new Error("failed"); }), /failed/);
    assert.throws(() => run.observe!("refused", () => assert.fail("ran")), /not started/);
    const where = { entry: "book", revision: db.snapshot("book")!.revision };
    assert.deepEqual(events, [
      { ...where, type: "execute", name: "label" },
      { ...where, type: "service", name: "inner" }, "inner closed", "label closed",
      { ...where, type: "service", name: "outer" }, "outer closed",
      { ...where, type: "service", name: "refused" },
    ]);
  } finally {
    db.close();
  }
});

/** A database that writes down the names of what runs, or of another kind of work. */
function observed(type: IAutoMovieCompilerExecution["type"] = "execute"): { readonly db: IDatabase; readonly names: string[] } {
  const names: string[] = [];
  const db: IDatabase = createDatabase({
    observe(event): void {
      if (event.type === type) names.push(event.name);
    },
  });
  return { db, names };
}

function nameOf(context: IAutoMovieCompilerQueryContext, id: string): string | undefined {
  return context.member("sequence", id)?.field("name")?.value ?? undefined;
}

function recordOf(db: IDatabase, name: string): IRecord {
  return [...db.store.records.values()].find((record) => record.query.name === name)!;
}

test("declarations, pinned states and the peak of a request are counted apart", (): void => {
  const db: IDatabase = createDatabase({ capacity: 0 });
  db.submit("", [sequence("one")]);
  const prior: number = db.memory().inputs;
  db.submit("", { add: [sequence("two")] });
  const a: ISourcePin = db.pin("");
  const b: ISourcePin = db.pin("");
  assert.equal(db.memory().snapshots, 1);
  assert.equal(db.memory().pinned, 0);
  db.submit("", { update: [sequence("one", "new")] });
  assert.equal(db.memory().pinned, prior);
  a.release();
  assert.equal(db.memory().pinned, prior);
  b.release();
  assert.equal(db.memory().pinned, 0);
  const allocate: ReturnType<typeof query<Uint8Array>> = query(db, "large", () => new Uint8Array(8192));
  read(db, (context) => allocate(context, ""));
  assert.ok(db.memory().peak >= 8192);
  assert.equal(db.memory().retained, 0);
  read(db, () => 1);
  assert.equal(db.memory().peak, 0);
  db.close();
  assert.equal(db.memory().inputs, 0);
});

test("a declaration that comes, goes and comes back is seen in its own entry alone", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  function place(id: string, seed?: number): IAutoMovieEnvironmentDeclaration {
    return { type: "environment", id, ...(seed !== undefined && { seed }), entries: [] };
  }
  const name: ReturnType<typeof query<number | string | undefined>> = query(db, "label", (context, id) => {
    const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieEnvironmentDeclaration> | undefined = context.member("environment", id);
    if (!member) return "missing";
    const field: IAutoMovieCompilerQueryContext.IField<number | undefined> | undefined = member.field("seed");
    return field ? field.value : "absent";
  });
  const run: IAutoMovieCompilerRequest["run"] = db.bind("entry", []);
  function value(): number | string | null | undefined {
    return run({}, (context) => ({ success: true, value: name(context, "a") })).value;
  }
  assert.equal(value(), "missing");
  db.submit("entry", [place("a")]);
  assert.equal(value(), "absent");
  db.submit("entry", { add: [place("b")] });
  assert.equal(value(), "absent");
  assert.deepEqual(names, ["label", "label"]);
  db.submit("entry", { update: [{ ...place("a"), seed: undefined }] });
  assert.equal(value(), undefined);
  const pin: ISourcePin = db.pin("entry");
  const prior: IAutoMovieCompilerRequest["run"] = db.bind(pin, []);
  db.submit("entry", { update: [place("a")] });
  assert.equal(value(), "absent");
  db.submit("entry", { remove: [place("a")] });
  db.submit("entry", { add: [place("a", 7)] });
  assert.equal(value(), 7);
  assert.equal(prior({}, (context) => ({ success: true, value: name(context, "a") })).value, undefined);
  assert.equal(read(db, (context) => name(context, "a")), "missing");
  pin.release();
  const after: ReturnType<typeof prior> = prior({}, () => assert.fail("a released pin was read"));
  assert.ok(!after.success);
  assert.equal(after.errors[0]!.kind, "stale");
  assert.equal(value(), 7);
});

test("a declaration that returns with equal content runs nothing again", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  const label: ReturnType<typeof query<string | undefined>> = query(db, "label", nameOf);
  db.submit("", [sequence("a", "red")]);
  assert.equal(read(db, (context) => label(context, "a")), "red");
  db.submit("", { remove: [sequence("a")] });
  db.submit("", { add: [sequence("a", "red")] });
  assert.equal(read(db, (context) => label(context, "a")), "red");
  assert.deepEqual(names, ["label"]);
});

test("inline declarations lie over the entry and are no edit of it", (): void => {
  const db: IDatabase = createDatabase();
  const local: IAutoMovieSequence & Record<"name", string> = { ...sequence("a"), name: "bound" };
  const call: ReturnType<IDatabase["bind"]> = db.bind("", [local]);
  const name: ReturnType<typeof query<string | undefined>> = query(db, "name", nameOf);
  local.name = "mutated";
  const nested: IAutoMovieCompilerRequest["run"] = call.extend(sequence("other"));
  assert.equal(nested({}, (context) => ({ success: true, value: name(context, "a") })).value, "bound");
  assert.equal(call({}, (context) => ({ success: true, value: name(context, "a") })).value, "bound");
  assert.equal(db.snapshot("")!.revision, 0);
  assert.equal(call({ local }, (context) => ({ success: true, value: name(context, "a") })).value, "mutated");
  local.name = "changed";
  assert.equal(call({ local }, (context) => ({ success: true, value: name(context, "a") })).value, "changed");
  assert.equal(call({}, (context) => ({ success: true, value: name(context, "a") })).value, "bound");
  db.submit("", [sequence("a", "published")]);
  db.submit("", { add: [sequence("b", "sibling")] });
  assert.equal(call({}, (context) => ({ success: true, value: name(context, "b") })).value, "sibling");
  assert.equal(call({}, (context) => ({ success: true, value: name(context, "a") })).value, "bound");
  assert.equal(read(db, (context) => name(context, "a")), "published");
});

test("an inline declaration that the request before bound is taken as it was", (): void => {
  const db: IDatabase = createDatabase();
  assert.ok(db.submit("", [sequence("a")]).success);
  const rootOf = (name: string): unknown => {
    let root: unknown;
    const answer = db.bind("", []).extend(sequence("inline", name))({}, (context) => {
      root = [...db.seen(context).forest.roots.values()].find(({ node }) => node.id === "inline");
      return { success: true, value: null };
    });
    assert.ok(answer.success && root !== undefined);
    return root;
  };
  const first: unknown = rootOf("one");
  assert.equal(rootOf("one"), first);
  assert.notEqual(rootOf("two"), first);
  db.close();
});

test.each([16, 32])("an inline edit keeps unchanged fields and bounds comparisons for %i versions", (count) => {
  const db = createDatabase();
  const bind = db.bind("", []);
  const rates = new Set<unknown>();
  let reads = 0;
  bind({}, () => {
    for (let i = 0; i < count; ++i) {
      const local = { ...sequence("local"), get name() { ++reads; return String(i); } };
      const result = bind({ local }, (context) => {
        const group = db.seen(context).forest.collections.get(collectionKey("sequence"))!;
        rates.add(group.members.get("local")!.fields.get("rate")!);
        return { success: true, value: nameOf(context, "local") };
      });
      assert.equal(result.value, String(i));
    }
    return { success: true, value: null };
  });
  // Speculative equality must leave each accessor for its one snapshot read.
  assert.deepEqual({ fields: rates.size, reads }, { fields: 1, reads: count });
  db.close();
});

test.each([4, 8])("owner proofs charge %i records through rejection, publication and replacement", (count) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const roots = Array.from({ length: count }, (_, i) => sequence(String(i), "first"));
    assert.ok(db.submit("", roots).success);
    const label = query(db, "owner-label", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const ask = () => read(db, (context) => roots.map(({ id }) => label(context, id)));
    assert.deepEqual(ask(), roots.map(() => "first"));
    const { store } = db;
    const forest = db.snapshot("")!;
    const rows = [...store.records.values()];
    assert.equal(rows.length, count);
    const members = rows.flatMap((row) => row.scope!.members);
    assert.equal(members.length, count);
    const scope = { members, collections: [], children: [] };
    read(db, () => {
      const original = store.bytes;
      const before = trial.usage();
      assert.ok(scopeHolds(store, scope, forest));
      assert.equal(trial.usage().spent.dependencies - before.spent.dependencies, count);
      assert.throws(() => keepReached(store, () => {
        assert.equal(trial.usage().live, before.live + 8 * count);
        throw new Error("interrupted selection");
      }, () => assert.fail("a record was retired")), /interrupted selection/u);
      assert.equal(trial.usage().live, before.live);
      // Three references plus the record, order, incoming count and pending capacity.
      const base = 24 + 40 * count;
      const rejected = trial.usage();
      let misses = 0;
      indexOwners(store, () => {
        ++misses;
        return [];
      });
      assert.equal(store.ownerIndex, undefined);
      assert.equal(misses, 1);
      // Two pending rows cost four comparisons. Three cost six and four cost twelve.
      assert.equal(trial.usage().spent.dependencies - rejected.spent.dependencies, count === 4 ? 2 : 4);
      assert.equal(trial.usage().allocated - rejected.allocated, base);
      assert.equal(trial.usage().live, rejected.live);
      const published = trial.usage();
      indexOwners(store, () => [forest]);
      const edges = rows.reduce((sum, row) => sum + row.edges.length, 0);
      // Visit each record, compare its member and subscribe to that member.
      assert.equal(trial.usage().spent.dependencies - published.spent.dependencies, 3 * count + edges);
      // Each distinct declaration adds one member entry and one reader.
      const kept = base + 24 * count;
      assert.equal(trial.usage().allocated - published.allocated, kept);
      assert.equal(store.bytes - original, kept);
      assert.equal(trial.usage().live, published.live);
    });
    const index = store.ownerIndex;
    assert.ok(index && index.pending.size === 0);
    assert.ok(db.submit("", { update: [sequence("0", "second")] }).success);
    assert.deepEqual([...index.pending], [rows[0]]);
    read(db, () => {
      const before = trial.usage().spent.dependencies;
      assert.equal(scopeHolds(store, scope, db.snapshot("")!), false);
      assert.equal(trial.usage().spent.dependencies - before, 1);
    });
    forgetOwners(store);
    assert.equal(store.charges.has(index), false);
    assert.deepEqual(ask(), roots.map((_, i) => i === 0 ? "second" : "first"));
    assert.equal(trial.usage().live, 0);
  } finally {
    db.close();
  }
});

test.each([[4, 2], [8, 4], [12, 4]])("stop proving %i owners at %i pending lookups", (count, cutoff) => {
  for (const missing of [cutoff - 1, cutoff]) {
    const trial = AutoMovieCompiler.createJobTrial();
    const db = createDatabase({ trial: () => trial });
    try {
      const ids = Array.from({ length: count }, (_, i) => String(i));
      const present = ids.slice(missing);
      assert.ok(db.submit("", present.map((id) => sequence(id, "present"))).success);
      const lookup = query(db, "owner-lookup", (context, id) =>
        context.member("sequence", id)?.field("name")?.value ?? "absent");
      const ask = () => read(db, (context) => ids.map((id) => lookup(context, id)));
      const expected = ids.map((_, i) => i < missing ? "absent" : "present");
      assert.deepEqual(ask(), expected);
      const { store } = db;
      const rows = [...store.records.values()];
      const forest = db.snapshot("")!;
      assert.equal(rows.length, count);
      read(db, () => {
        for (const row of rows) assert.ok(scopeHolds(store, row.scope!, forest));
        const before = trial.usage();
        indexOwners(store, () => [forest]);
        const after = trial.usage();
        assert.equal(after.live, before.live);
        if (missing === cutoff) {
          assert.equal(store.ownerIndex, undefined);
          // Each miss takes one candidate and one scope entry. The suffix needs no links.
          assert.equal(after.spent.dependencies - before.spent.dependencies, 2 * missing);
          assert.equal(after.allocated - before.allocated, 24 + 40 * count);
        } else {
          assert.ok(store.ownerIndex);
          assert.deepEqual([...store.ownerIndex.pending], rows.slice(0, missing));
        }
      });
      const edits = [...present].reverse().map((id) => sequence(id, "changed"));
      assert.ok(db.submit("", { update: edits }).success);
      assert.deepEqual(ask(), expected.map((name) => name === "absent" ? name : "changed"));
      assert.ok(db.submit("", {
        add: ids.slice(0, missing).map((id) => sequence(id, "present")),
        update: present.map((id) => sequence(id, "present")),
      }).success);
      assert.deepEqual(ask(), ids.map(() => "present"));
    } finally {
      db.close();
    }
  }
});

test.each([8, 16])("retiring a prefix of %i rows carries only the surviving owners into the index", (count) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const roots = Array.from({ length: count }, (_, i) => sequence(String(i), "first"));
    assert.ok(db.submit("", roots).success);
    const label = query(db, "owner-prefix", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const ask = () => read(db, (context) => roots.map(({ id }) => label(context, id)));
    assert.deepEqual(ask(), roots.map(() => "first"));
    const { store } = db;
    const rows = [...store.records.values()];
    const forest = db.snapshot("")!;
    const last = rows.slice(-2);
    assert.equal(rows.length, count);
    read(db, () => {
      const retired: IRecord[] = [];
      const before = trial.usage();
      keepReached(store, (row) => last.includes(row), (row) => retired.push(row), undefined, () => [forest]);
      const after = trial.usage();
      assert.deepEqual(retired, rows.slice(0, -2));
      assert.deepEqual([...store.ownerIndex!.slots.keys()], last);
      assert.equal(after.live, before.live);
      // One selection, then at most one move and one index visit per survivor.
      const bound = 8 * (count + 2 * last.length);
      assert.ok(after.spent.traversed - before.spent.traversed <= bound);
      forgetOwners(store);
      const control = trial.usage();
      indexOwners(store, () => [forest], rows);
      assert.deepEqual([...store.ownerIndex!.slots.keys()], last);
      assert.ok(8 * count + trial.usage().spent.traversed - control.spent.traversed > bound);
    });
    assert.deepEqual(ask(), roots.map(() => "first"));
  } finally {
    db.close();
  }
});

test.each([16, 32])("owner checks share the selection of %i named rows", (count) => {
  const db = createDatabase();
  const parts = Array.from({ length: count }, (_, i) => ({ ...box().parts[0]!, id: String(i) }));
  assert.ok(db.submit("", [{ ...box(), parts }]).success);
  const row = query(db, "row", (context, id) =>
    context.member("model", "box")?.child("parts")?.named(id)?.child("id")?.value,
  );
  read(db, (context) => parts.map(({ id }) => row(context, id)));
  const forest = db.snapshot("")!;
  const key = collectionKey("model");
  const member = forest.collections.get(key)!.members.get("box")!;
  let reads = 0;
  const data = { ...member.data, parts: parts.map(({ id, ...rest }) =>
    ({ ...rest, get id() { ++reads; return id; } })) };
  const collections = new Map(forest.collections);
  const fields = new Map(member.fields);
  fields.set("parts", { digest: fields.get("parts")!.digest });
  collections.set(key, { members: new Map([["box", { ...member, data, fields }]]) });
  db.store.editions = { before: db.store.requests, present: db.store.requests };
  keepOwned(db.store, () => [{ ...forest, collections }], () => assert.fail("A row was lost"));
  assert.ok(reads > 0 && reads <= 3 * count, String(reads));
  db.close();
});

test("a pin that outlived its session is refused and brings nothing back", (): void => {
  const db: IDatabase = createDatabase();
  const pin: ISourcePin = db.pin("");
  db.close();
  assert.ok(db.signal.aborted);
  const call: ReturnType<typeof query<number>> = query(db, "late", () => assert.fail("a closed session computed"));
  const result: ReturnType<IAutoMovieCompilerRequest["run"]> =
    db.bind(pin, [])({}, (context) => ({ success: true, value: call(context, "") }));
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.kind, "stale");
  assert.equal(db.store.queries.size, 0);
  pin.release();
});

test.each([8, 16])("one preparation for %i repeated scoped definitions across a conflict and undo", (count) => {
  const { db, names } = observed();
  const scope = [{ type: "sequence", id: "outer" }];
  const input = (different: boolean, move: number) => ({
    ...sequence("outer"),
    uses: Array.from({ length: count }, (_, index) =>
      sequence("shared", different && index === count - 1 ? "changed" : "first", {
        file: "repeat.ts", line: move + index + 1, column: 1,
      })),
  });
  function lookup(session: IDatabase) {
    const label = query(session, "scoped.label", (context, id) =>
      context.member("sequence", id, scope)?.field("name")?.value);
    const run = session.bind("", []);
    return () => run({}, (context) => ({
      success: true,
      value: Array.from({ length: count }, () => label(context, "shared")),
    }));
  }
  const readNames = lookup(db);
  try {
    for (const [different, move] of [[false, 0], [false, 20], [true, 20], [false, 0]] as const) {
      const source = input(different, move);
      const edit = db.submit("", [source]);
      assert.equal(edit.success, !different);
      if (!edit.success) assert.deepEqual(edit.errors.map(({ kind, segments, sources }) =>
        [kind, segments, sources.map(({ line }) => line)]), [
        ["duplicate", [0, "uses", count - 1, "id"], [move + 1, move + count]],
      ]);
      const answer = readNames();
      assert.deepEqual(answer.value, Array(count).fill("first"));
      assert.equal(answer.success, !different);
      const fresh = createDatabase();
      try {
        assert.equal(fresh.submit("", [structuredClone(source)]).success, !different);
        assert.deepEqual(answer, lookup(fresh)());
      } finally {
        fresh.close();
      }
      assert.deepEqual(names, ["scoped.label"]);
    }
  } finally {
    db.close();
  }
});

test("inline copies and comparisons share the trial of the enclosing request", () => {
  // Two copies of two bytes, one compared pair of two 8-byte slots, and the two bytes of both sides.
  const traversed = 2 * 2 + 16 + 2 * 2;
  const owner = AutoMovieCompiler.createJobTrial({ traversed });
  const peer = AutoMovieCompiler.createJobTrial();
  let trial = owner;
  const db = createDatabase({ trial: () => trial });
  const local = {
    ...sequence("outer"),
    uses: [1, 2].map(() => ({ ...sequence("inner"), samples: Uint8Array.of(1, 2) })),
  };
  try {
    const run = db.bind("", []);
    const value = run({}, () => {
      trial = peer;
      const inner = run({ local }, (context) => ({
        success: true, value: context.member("sequence", "outer")?.field("id")?.value,
      }));
      assert.deepEqual(inner, { success: true, value: "outer" });
      return { success: true, value: inner.value };
    });
    assert.deepEqual(value, { success: true, value: "outer" });
    const usage = owner.usage();
    assert.equal(usage.spent.traversed, traversed);
    assert.equal(usage.exceeded, null);
    const listBytes = 8 * local.uses.length;
    assert.equal(listBytes, 16);
    assert.equal(usage.allocated - listBytes, 4);
    assert.equal(usage.live, 0);
    assert.equal(peer.usage().spent.traversed, 0);
    const invalid = { ...local, z: Symbol("invalid") };
    const failed = run({ local: invalid }, () => assert.fail("Invalid input must stop the read"));
    assert.ok(!failed.success);
    assert.equal(peer.usage().allocated - listBytes, 4);
    assert.equal(peer.usage().live, 0);
  } finally {
    db.close();
  }
});

test("two rows of one name are told, submitted or inline, and their declaration is read", (): void => {
  const db: IDatabase = createDatabase();
  const part: IAutoMovieModelDeclaration["parts"][number] = box().parts[0]!;
  const front: typeof part = { ...part, location: { file: "front.ts", line: 2, column: 1 } };
  const back: typeof part = { ...part, location: { file: "back.ts", line: 3, column: 1 } };
  const model: IAutoMovieModelDeclaration = { ...box(), parts: [front, back] };
  assert.ok(db.submit("", [{ ...model, parts: [front] }, { ...model, id: "other", parts: [back] }]).success);
  const submitted: ReturnType<IDatabase["submit"]> = db.submit("", { update: [model] });
  assert.ok(!submitted.success);
  assert.equal(submitted.value, true);
  assert.equal(db.snapshot("")!.revision, 2);
  const parts = (context: IAutoMovieCompilerQueryContext): IAutoMovieResult<number | undefined, never> =>
    ({ success: true, value: context.member("model", model.id)?.field("parts")?.value.length });
  const submittedRead = db.bind("", [])({}, parts);
  assert.ok(!submittedRead.success);
  assert.equal(submittedRead.value, 2);

  const inline = [
    db.bind("", [])({ local: model }, parts),
    db.bind("", [model])({}, parts),
  ];
  for (const res of inline) {
    assert.ok(!res.success);
    assert.equal(res.value, 2);
  }
  // Reading an unrelated clean root on a binding carrying an inline root with soft findings must succeed cleanly.
  const cleanOther = db.bind("", [model])({}, (context) => ({
    success: true,
    value: context.member("model", "other")?.field("parts")?.value.length,
  }));
  assert.deepEqual(cleanOther, { success: true, value: 1 });
  // The first row owns the name, whether its position or its content is read.
  const twice: IAutoMovieModelDeclaration = { ...model, parts: [{ ...front, color: "#112233" }, { ...back, color: "#445566" }] };
  const twiceRead = db.bind("", [twice])({}, (context) =>
    ({ success: true, value: context.member("model", model.id)?.child("parts")?.named(part.id)?.child("color")?.value }));
  assert.ok(!twiceRead.success);
  assert.equal(twiceRead.value, "#112233");
  for (const told of [
    submitted.errors,
    submittedRead.errors,
    ...inline.map((res) => (res.success ? [] : res.errors)),
  ]) {
    assert.deepEqual(told.map(({ kind }) => kind), ["duplicate"]);
    assert.deepEqual(told[0]!.segments.slice(-3), ["parts", 1, "id"]);
    assert.deepEqual(told[0]!.sources.map((source) => source.file), ["front.ts", "back.ts"]);
  }
});

test("an edit of one declaration inside another leaves those beside it", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  const play: readonly IAutoMovieCompilerOwner[] = [{ type: "sequence", id: "film" }, { type: "play", id: "play" }];
  const stage: readonly IAutoMovieCompilerOwner[] = [
    ...play, { type: "shot", id: "fixed" }, { type: "scene", id: "stage" },
  ];
  const body: ReturnType<typeof query<string | undefined>> = query(db, "body", (context, id) =>
    context.member("rig", id, [...stage, { type: "staging", id: "still" }])?.child("links")?.child(0)?.child("id")?.value);
  const motion: ReturnType<typeof query<string | undefined>> = query(db, "motion", (context, id) =>
    context.member("staging", id, stage)?.child("end")?.child("id")?.value);
  const gain: ReturnType<typeof query<number | undefined>> = query(db, "gain", (context, id) =>
    context.member("shot", id, play)?.child("exposure")?.child("iso")?.value);
  for (const iso of [100, 200]) {
    assert.ok(db.submit("", [stillFilm(iso, 0)]).success);
    assert.equal(read(db, (context) => body(context, "ball")), "ball");
    assert.equal(read(db, (context) => motion(context, "still")), "end");
    assert.equal(read(db, (context) => gain(context, "fixed")), iso);
    assert.equal(read(db, (context) => context.member("rig", "ball")), undefined);
  }
  assert.deepEqual(names, ["body", "motion", "gain", "gain"]);
});

test("only options that exclude each other may share an id", (): void => {
  const db: IDatabase = createDatabase();
  const model: IAutoMovieModelDeclaration = box();
  const part: IAutoMovieModelDeclaration["parts"][number] = model.parts[0]!;
  const small: typeof part = { ...part, when: { axis: "size", option: "small" } };
  const large: typeof part = { ...part, when: { axis: "size", option: "large" } };
  const blue: typeof part = { ...part, when: { axis: "color", option: "blue" } };
  assert.ok(db.submit("", [{ ...model, parts: [small, large] }]).success);
  for (const parts of [[small, large, large], [small, blue], [part, large], [small, part]]) {
    const result: ReturnType<IDatabase["submit"]> = db.submit("", [{ ...model, parts }]);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.kind, "duplicate");
  }
});

test.each([8, 16])("a session keeps the first source of %i exclusive choices through edits and undo", (count) => {
  using compiler = new AutoMovieCompiler();
  const model = box();
  const rows = Array.from({ length: count }, (_, index) => ({
    ...model.parts[0]!,
    when: { axis: "size", option: String(index) },
    location: { file: "choices.ts", line: index + 1, column: 1 },
  }));
  const clean = { ...model, parts: rows };
  assert.ok(compiler.replace([clean]).success);
  for (const line of [1, 101, 1]) {
    const parts = [
      { ...rows[0]!, location: { ...rows[0]!.location, line } },
      ...rows.slice(1),
      { ...rows.at(-1)!, location: { file: "end.ts", line: 13, column: 1 } },
      { ...model.parts[0]!, location: { file: "all.ts", line: 7, column: 1 } },
    ];
    const edited = { ...model, parts };
    const result = compiler.replace([edited]);
    using fresh = new AutoMovieCompiler();
    const cold = fresh.replace([structuredClone(edited)]);
    assert.ok(!result.success && !cold.success);
    assert.deepEqual(result.errors, cold.errors);
    assert.deepEqual(result.errors.map(({ kind, segments, sources }) => [
      kind, segments.slice(-3), sources.map((item) => [item.file, item.line]),
    ]), [
      ["duplicate", ["parts", count, "id"], [["choices.ts", count], ["end.ts", 13]]],
      ["duplicate", ["parts", count + 1, "id"], [["choices.ts", line], ["all.ts", 7]]],
    ]);
  }
  assert.ok(compiler.replace([clean]).success);
});

test("a kind that the session has never heard of states what it is made of", (): void => {
  const kinds: DeclarationKinds = new Map<string, IDeclarationKind>([
    ["orchard", { rows: {
      trees: { type: "tree", ids: "plants", choice: { field: "season", variable: "axis", admits: "option" } },
      shrubs: { type: "shrub", ids: "plants" },
      tools: {},
      wagons: { type: ["cart", "sledge"], rows: { loads: { type: "load" } } },
    } }],
    ["meadow", { space: "orchard" }],
    ["fruit", {}],
  ]);
  const fruit = (id: string, color: string): object => ({ type: "fruit", id, color });
  const root = (type: string, fields: object): IAutoMovieDeclaration =>
    ({ type, id: "north", ...fields }) as object as IAutoMovieDeclaration;
  function errorsOf(...nodes: readonly IAutoMovieDeclaration[]): readonly string[] {
    const result: ReturnType<IDatabase["submit"]> = createDatabase({}, kinds).submit("", nodes);
    return result.success ? [] : result.errors.map(({ kind }) => kind);
  }
  function pathsOf(node: IAutoMovieDeclaration): readonly string[] {
    const result: ReturnType<IDatabase["submit"]> = createDatabase({}, kinds).submit("", [node]);
    return result.success ? [] : result.errors.map(({ kind, path }) => `${kind} ${path}`);
  }

  const db: IDatabase = createDatabase({}, kinds);
  assert.ok(db.submit("", [root("orchard", {
    trees: [{ id: "old", fruit: fruit("one", "red") }, { id: "young", fruit: fruit("one", "green") }],
    tools: [{ type: "ladder", id: "long", fruit: fruit("one", "yellow") }],
    wagons: [{ type: "cart", id: "old", loads: [{ id: "first", fruit: fruit("one", "black") }] }],
    // Rows of a field that the kind does not name own nothing.
    parts: [{ id: "gate", fruit: fruit("one", "blue") }],
  })]).success);
  function colorIn(...inner: readonly IAutoMovieCompilerOwner[]): unknown {
    const key: string = collectionKey("fruit" as IAutoMovieDeclaration["type"], [{ type: "orchard", id: "north" }, ...inner]);
    return db.snapshot("")!.collections.get(key)?.members.get("one")?.data.color;
  }
  assert.equal(colorIn({ type: "tree", id: "old" }), "red");
  assert.equal(colorIn({ type: "tree", id: "young" }), "green");
  assert.equal(colorIn({ type: "ladder", id: "long" }), "yellow");
  assert.equal(colorIn({ type: "cart", id: "old" }, { type: "load", id: "first" }), "black");
  assert.equal(colorIn({ type: "part", id: "gate" }), undefined);
  assert.equal(colorIn(), "blue");

  const spring: object = { id: "a", season: { axis: "season", option: "spring" } };
  const autumn: object = { id: "a", season: { axis: "season", option: "autumn" } };
  assert.deepEqual(errorsOf(root("orchard", { trees: [spring, autumn] })), []);
  assert.deepEqual(errorsOf(root("orchard", { trees: [spring, spring] })), ["duplicate"]);
  assert.deepEqual(errorsOf(root("orchard", { trees: [{ id: "a" }], shrubs: [{ id: "a" }] })), ["duplicate"]);
  assert.deepEqual(errorsOf(root("orchard", {}), root("meadow", {})), ["duplicate"]);

  // A row is told by its place, whatever the kind that it belongs to.
  const cart: object = { type: "cart", id: "a" };
  assert.deepEqual(pathsOf(root("orchard", { wagons: [cart, cart] })), ["duplicate $[0].wagons[1].id"]);
  assert.deepEqual(pathsOf(root("orchard", { wagons: [{ ...cart, loads: [{ id: "x" }, { id: "x" }] }] })), ["duplicate $[0].wagons[0].loads[1].id"]);
  assert.deepEqual(pathsOf(root("orchard", { wagons: [{ id: "a" }] })), ["range $[0].wagons[0].type"]);
  assert.deepEqual(pathsOf(root("orchard", { wagons: [{ ...cart, type: "boat" }] })), ["range $[0].wagons[0].type"]);
  assert.deepEqual(pathsOf(root("orchard", { wagons: [{ type: "cart" }] })), ["range $[0].wagons[0].id"]);
  assert.deepEqual(pathsOf(root("orchard", { trees: [{ id: "a", season: { axis: "season", option: [] } }] })), ["range $[0].trees[0].season"]);
  // A list of the same name elsewhere is no list of this kind.
  assert.deepEqual(pathsOf(root("orchard", { plan: { wagons: [cart, cart] } })), []);
});

test("the kinds of a session are built by the first declaration that needs them, and once", (): void => {
  let built: number = 0;
  const db: IDatabase = createDatabase({}, () => {
    ++built;
    return new Map<string, IDeclarationKind>([["fruit", {}]]);
  });
  try {
    assert.equal(built, 0);
    const fruit = (id: string): IAutoMovieDeclaration => ({ type: "fruit", id }) as object as IAutoMovieDeclaration;
    assert.ok(db.submit("", [fruit("one")]).success);
    assert.equal(built, 1);
    assert.ok(db.submit("", [fruit("two")]).success);
    assert.ok(db.snapshot("") !== undefined);
    assert.equal(built, 1);
  } finally {
    db.close();
  }
});

test("a field of an entry has no owners, whatever its name is in a kind", (): void => {
  const db: IDatabase = createDatabase();
  const entry: object = { type: "play", id: "one", layers: [{ id: "cup", subject: box() }] };
  assert.ok(db.submit("", [{ ...sequence("walk"), entries: [entry] } as object as IAutoMovieSequence]).success);
  const owners: readonly IAutoMovieCompilerOwner[] = [{ type: "sequence", id: "walk" }, { type: "play", id: "one" }];
  assert.ok(read(db, (context) => context.member("model", "box", owners) !== undefined));
  assert.ok(read(db, (context) => context.member("model", "box", [...owners, { type: "layer", id: "cup" }]) === undefined));
});

test("a row that is read by its id is followed, and one that is read by its slot is not", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  const model: IAutoMovieModelDeclaration = box();
  const first: IAutoMovieModelDeclaration["parts"][number] = { ...model.parts[0]!, color: "#112233" };
  const second: typeof first = { ...first, id: "second", color: "#445566" };
  const byName: ReturnType<typeof query<string | undefined>> = query(db, "byName", (context, id) => {
    const color: IAutoMovieCompilerQueryContext.IField<string | undefined> | undefined =
      context.member("model", id)?.child("parts")?.named("shape")?.child("color");
    const value: string | undefined = color?.value;
    for (let i: number = 0; i < 32; ++i) assert.equal(color?.value, value);
    return value;
  });
  const byIndex: ReturnType<typeof query<string | undefined>> = query(db, "byIndex", (context, id) =>
    context.member("model", id)?.child("parts")?.child(0)?.child("color")?.value);
  for (const parts of [[first, second], [second, first], [second], [first]]) {
    assert.ok(db.submit("", [{ ...model, parts }]).success);
    assert.equal(read(db, (context) => byName(context, model.id)), parts.includes(first) ? first.color : undefined);
    assert.equal(read(db, (context) => byIndex(context, model.id)), parts[0]!.color);
  }
  assert.equal(names.filter((name) => name === "byName").length, 3);
  assert.equal(names.filter((name) => name === "byIndex").length, 3);
  // The declaration, its parts, the row and its color, each once.
  for (const record of db.store.records.values()) assert.equal(record.edges.length, 4);
  const recolored: typeof first = { ...first, color: "#abcdef" };
  assert.ok(db.submit("", [{ ...model, parts: [recolored] }]).success);
  assert.equal(read(db, (context) => byName(context, model.id)), recolored.color);
  assert.equal(names.filter((name) => name === "byName").length, 4);
});

test("what was read is tested in its order, and an equal answer ends an edit", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  const env: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "set", seed: 1, entries: [],
  };
  db.submit("", [env, sequence("a", "1")]);
  const number: ReturnType<typeof query<number>> = query(db, "number", (context, id) => Number(nameOf(context, id)));
  const chosen: ReturnType<typeof query<number>> = query(db, "choose", (context, id) => {
    const seed: number | undefined = context.member("environment", "set")?.field("seed")?.value;
    return seed ? seed % 2 : number(context, id);
  });
  const parent: ReturnType<typeof query<number>> = query(db, "parent", (context, id) => 2 * chosen(context, id));
  const steps: readonly { readonly edit: IAutoMovieEnvironmentDeclaration[] | IAutoMovieSequence[]; readonly answer: number; readonly runs: readonly string[] }[] = [
    { edit: [], answer: 2, runs: ["parent", "choose"] },
    // The name was not read, because the seed decided.
    { edit: [sequence("a", "01")], answer: 2, runs: [] },
    { edit: [{ ...env, seed: 3 }], answer: 2, runs: ["choose"] },
    // Now the name decides, and it says 1 as the seed did.
    { edit: [{ ...env, seed: 0 }], answer: 2, runs: ["choose", "number"] },
    { edit: [sequence("a", "4")], answer: 8, runs: ["number", "choose", "parent"] },
  ];
  for (const step of steps) {
    db.submit("", { update: step.edit });
    assert.equal(read(db, (context) => parent(context, "a")), step.answer);
    assert.deepEqual(names.splice(0), step.runs);
  }
  // The seed is read before the name, so the changed name is not computed.
  db.submit("", { update: [env, sequence("a", "7")] });
  assert.equal(read(db, (context) => parent(context, "a")), 2);
  assert.deepEqual(names, ["choose", "parent"]);
});

test("what many have read is tested once for each edit", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed("verify");
  const leaf: ReturnType<typeof query<number>> = query(db, "leaf", (context, id) => Number(nameOf(context, id)));
  const branch: ReturnType<typeof query<number>> = query(db, "branch", (context, id) => leaf(context, "x") + Number(id));
  const sum: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
    let total: number = 0;
    for (let i: number = 0; i < 32; ++i) total += branch(context, String(i));
    return total;
  });
  assert.ok(db.submit("", [sequence("x", "3")]).success);
  // 32 times 3, and 0 to 31 add up to 496.
  assert.equal(read(db, (context) => sum(context, "")), 592);
  names.length = 0;
  assert.ok(db.submit("", { add: [sequence("other")] }).success);
  assert.equal(read(db, (context) => sum(context, "")), 592);
  assert.equal(names.filter((name) => name === "leaf").length, 1);
  assert.equal(names.length, 34);
  assert.ok(db.submit("", { update: [sequence("x", "6")] }).success);
  assert.equal(read(db, (context) => sum(context, "")), 688);
});

test("an answer that read nothing is no reading, so it is never tested", (): void => {
  const verified: string[] = [];
  const executed: string[] = [];
  const db: IDatabase = createDatabase({
    observe(event): void {
      if (event.type === "verify") verified.push(event.name);
      if (event.type === "execute") executed.push(event.name);
    },
  });
  const constant: ReturnType<typeof query<number>> = query(db, "constant", (_context, id) => Number(id));
  const sum: ReturnType<typeof query<number>> = query(db, "sum", (context, id) => {
    let total: number = 0;
    for (let i: number = 1; i <= 32; ++i) total += constant(context, String(i));
    return total + Number(nameOf(context, id));
  });
  assert.ok(db.submit("", [sequence("x", "3")]).success);
  // 1 to 32 add up to 528.
  assert.equal(read(db, (context) => sum(context, "x")), 531);
  assert.equal(executed.splice(0).length, 33);
  assert.ok(db.submit("", { add: [sequence("other")] }).success);
  assert.equal(read(db, (context) => sum(context, "x")), 531);
  assert.deepEqual(executed, []);
  assert.ok(db.submit("", { update: [sequence("x", "6")] }).success);
  assert.equal(read(db, (context) => sum(context, "x")), 534);
  assert.deepEqual(executed, ["sum"]);
  assert.deepEqual(verified, ["sum", "sum"]);
  for (const record of db.store.records.values()) assert.equal(record.readers, 0);
});

test.each([16, 32])("unrelated inline declarations reuse checked reads across %i views", (count) => {
  const { db, names } = observed();
  const leaf = query(db, "leaf", nameOf);
  const parent = query(db, "parent", (context, id) => leaf(context, id));
  const members = query(db, "members", (context) => context.index("sequence").map(({ id }) => id));
  assert.ok(db.submit("", [sequence("x", "original")]).success);
  const ask = (locals: readonly IAutoMovieSequence[]) =>
    db.bind("", locals)({}, (context) => ({
      success: true,
      value: [parent(context, "x"), members(context, "")],
    })).value;
  assert.deepEqual(ask([]), ["original", ["x"]]);
  for (let i = 0; i < count; ++i)
    assert.deepEqual(ask([sequence(String(i))]), ["original", ["x", String(i)]]);
  assert.equal(names.filter((name) => name === "members").length, count + 1);
  assert.equal(names.filter((name) => name === "parent").length, 1);
  assert.equal(names.filter((name) => name === "leaf").length, 1);
  const pin = db.pin("");
  assert.ok(db.submit("", { add: [sequence("more")] }).success);
  assert.equal(db.bind(pin, [])({}, (context) => ({
    success: true, value: parent(context, "x"),
  })).value, "original");
  assert.equal(names.filter((name) => name === "parent").length, 1);
  assert.deepEqual(ask([sequence("x", "outer"), sequence("x", "nearer")]), ["nearer", ["x", "more"]]);
  assert.deepEqual(ask([]), ["original", ["x", "more"]]);
  assert.ok(db.submit("", { update: [sequence("x", "changed")] }).success);
  assert.equal(read(db, (context) => leaf(context, "x")), "changed");
  assert.deepEqual(ask([sequence("new")]), ["changed", ["x", "more", "new"]]);
  pin.release();
  db.close();
});

test.each([16, 32])("the same inline call repeated %i times keeps one edge per set of roots", (count) => {
  const { db, names } = observed();
  const leaf = query(db, "leaf", nameOf);
  const local = db.bind("", []);
  const repeat = query(db, "repeat", () => {
    let total = 0;
    for (let i = 0; i < count; ++i)
      total += local({ local: sequence("a", "hi") }, (context) => ({
        success: true, value: leaf(context, "a")!.length,
      })).value!;
    return total;
  });
  assert.equal(read(db, (context) => repeat(context, "")), 2 * count);
  assert.deepEqual(names, ["repeat", "leaf"]);
  assert.equal(recordOf(db, "repeat").edges.length, 1);
  assert.equal(recordOf(db, "leaf").readers, 1);
  db.close();
});

test("a call that is repeated is written down once", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  const leaf: ReturnType<typeof query<string>> = query(db, "leaf", (context, id) => nameOf(context, id) ?? "");
  const repeat: ReturnType<typeof query<number>> = query(db, "repeat", (context, id) => {
    let total: number = 0;
    for (let i: number = 0; i < 32; ++i) total += leaf(context, id).length;
    return total;
  });
  assert.ok(db.submit("", [sequence("a", "hi")]).success);
  assert.equal(read(db, (context) => repeat(context, "a")), 64);
  assert.equal(recordOf(db, "repeat").edges.length, 1);
  assert.equal(recordOf(db, "leaf").readers, 1);
  assert.deepEqual(names.splice(0), ["repeat", "leaf"]);
  assert.ok(db.submit("", { add: [sequence("other")] }).success);
  assert.equal(read(db, (context) => repeat(context, "a")), 64);
  assert.deepEqual(names, []);
  assert.ok(db.submit("", { update: [sequence("a", "hey")] }).success);
  assert.equal(read(db, (context) => repeat(context, "a")), 96);
  assert.deepEqual(names, ["leaf", "repeat"]);
  assert.equal(recordOf(db, "leaf").readers, 1);
});

test("runs, written reads and made answers go by the unique inputs, whatever the count of calls and consumers", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  const ids: readonly string[] = ["a", "b", "c"];
  assert.ok(db.submit("", ids.map((id) => sequence(id, id.toUpperCase()))).success);
  const made: Set<object> = new Set();
  let calls: number = 0;
  const leaf: ReturnType<typeof query<{ readonly name: string }>> = query(db, "leaf", (context, id) => ({ name: nameOf(context, id)! }));
  const consumers = ["first", "second", "third", "fourth"].map((name) => query(db, name, (context) => {
    let text: string = "";
    for (let time: number = 0; time < 8; ++time)
      for (const id of ids) {
        const answer: { readonly name: string } = leaf(context, id);
        ++calls;
        made.add(answer);
        text += answer.name;
      }
    return text;
  }));
  for (let time: number = 0; time < 5; ++time)
    for (const consumer of consumers) assert.equal(read(db, (context) => consumer(context, "")), "ABC".repeat(8));
  // Four consumers ask three names eight times each, and each of them runs once.
  assert.equal(calls, 96);
  assert.equal(names.filter((name) => name === "leaf").length, ids.length);
  assert.equal(names.length, ids.length + consumers.length);
  assert.equal(made.size, ids.length);
  const records: readonly IRecord[] = [...db.store.records.values()];
  assert.equal(records.length, ids.length + consumers.length);
  for (const record of records) {
    const isLeaf: boolean = record.query.name === "leaf";
    assert.equal(record.readers, isLeaf ? consumers.length : 0);
    if (!isLeaf) assert.equal(record.edges.length, ids.length);
  }
});

test.each([undefined, 0])("the order of the questions changes no answer of a database with a capacity of %s", (capacity): void => {
  const names: readonly string[] = ["one", "two", "three"];
  const { kept, fresh } = readEveryOrder(
    () => {
      const db: IDatabase = createDatabase(capacity === undefined ? {} : { capacity });
      assert.ok(db.submit("", names.map((id) => sequence(id, id.toUpperCase()))).success);
      const label: ReturnType<typeof query<Float64Array>> = query(db, "label", (context, id) =>
        Float64Array.from(nameOf(context, id)!, (letter) => 1 / letter.charCodeAt(0)));
      const sum: ReturnType<typeof query<number>> = query(db, "sum", (context, input) =>
        input.split(",").reduce((whole, id) => label(context, id).reduce((part, one) => part + one, whole), 0));
      return (input) => read(db, (context) => sum(context, input));
    },
    [...names, "one,two", "two,one", "one,two,three"],
  );
  assert.deepEqual(kept, fresh);
});

test("the order in which two sessions ask one shared store changes no answer, and each input runs once", (): void => {
  const runs: number[] = [];
  const inputs: readonly number[] = [0, -0, 0.1, 3];
  const open = (): ((question: { readonly session: number; readonly input: number }) => number) => {
    const shared: IAutoMovieCompilerSharedStore = AutoMovieCompiler.createSharedStore({ version: "one" });
    const sessions = [0, 1].map(() => {
      const db: IDatabase = createDatabase({
        shared,
        identity: () => ({ productionDigest: "p", compilerDigest: "c", runtime: "node", platform: "any", architecture: "any" }),
      });
      const share = db.register<number, number, never>({
        name: "share",
        execute(_context, { input }) {
          runs.push(input);
          return { success: true, value: input / 3 };
        },
      });
      return (input: number): number => {
        const result = read(db, (context) => share(context, { input }));
        assert.ok(result.success);
        return result.value;
      };
    });
    return ({ session, input }) => sessions[session]!(input);
  };
  const questions = [0, 1].flatMap((session) => inputs.map((input) => ({ session, input })));
  const { kept, fresh } = readEveryOrder(open, questions);
  assert.deepEqual(kept, fresh);
  runs.length = 0;
  const ask = open();
  for (const question of [...questions, ...questions]) ask(question);
  assert.deepEqual(runs, inputs);
});

test("independent wanted edit stops at the first changed choice and replaces the old directed read", () => {
  const db = createDatabase();
  const runs: string[] = [];
  const source = query(db, "first.available", (context, id) => {
    runs.push(id);
    const value = nameOf(context, id);
    if (value === "expired") throw new Error("expired source " + id);
    return value!;
  });
  const selected = query(db, "first.selected", (context, id) => {
    runs.push("choice");
    return source(context, nameOf(context, id)!);
  });
  const parent = query(db, "first.result", (context, id) => {
    runs.push("outer");
    return selected(context, id).toUpperCase();
  });
  const show = () => read(db, (context) => parent(context, "choose"));
  const change = (choice: string, a: string, b: string): void => {
    assert.ok(db.submit("", [sequence("choose", choice), sequence("a", a), sequence("b", b)]).success);
  };
  const expect = (choice: string, result: string, calls: readonly string[]): number => {
    assert.equal(show(), result);
    assert.deepEqual(runs.splice(0), calls);
    const current = [...db.store.records.values()].find(({ query }) => query.name === "first.selected")!;
    assert.deepEqual(current.edges.flatMap((edge) =>
      edge.type === "record" ? [edge.record.key.input] : edge.mode === "value" ? [edge.id] : []), ["choose", choice]);
    return current.serial;
  };
  try {
    change("a", "red", "red");
    const first = expect("a", "RED", ["outer", "choice", "a"]);
    change("b", "expired", "red");
    assert.equal(expect("b", "RED", ["choice", "b"]), first);
    change("b", "blue", "red");
    assert.equal(expect("b", "RED", []), first);
    change("b", "blue", "blue");
    const next = expect("b", "BLUE", ["b", "choice", "outer"]);
    assert.ok(next > first);
    change("a", "blue", "expired");
    assert.equal(expect("a", "BLUE", ["choice", "a"]), next);
    change("a", "blue", "green");
    assert.equal(expect("a", "BLUE", []), next);
    change("a", "expired", "green");
    assert.throws(show, /expired source a/);
    assert.deepEqual(runs.splice(0), ["a"]);
    change("a", "red", "green");
    assert.ok(expect("a", "RED", ["a", "choice", "outer"]) > next);
  } finally {
    db.close();
  }
});

test.each([8, 16])("retains %i selector chains through equal, unused, edit and undo with and without charges", (count) => {
  const ids = Array.from({ length: count }, (_, i) => "selector" + i);
  const fresh = (target: string, left: string, right: string) => {
    const db = createDatabase();
    try {
      assert.ok(db.submit("", [...ids.map((id) => sequence(id, target)),
        sequence("left", left), sequence("right", right)]).success);
      const selected = query(db, "selected", (context, id) => nameOf(context, nameOf(context, id)!)!);
      const label = query(db, "label", (context, id) => selected(context, id).toUpperCase());
      return ids.map((id) => read(db, (context) => label(context, id)));
    } finally {
      db.close();
    }
  };
  const controls = {
    cold: fresh("left", "red", "red"), warm: fresh("left", "red", "red"),
    equal: fresh("right", "red", "red"), unused: fresh("right", "green", "red"),
    edit: fresh("right", "green", "blue"), undo: fresh("right", "green", "red"),
  };
  const run = (metered: boolean) => {
    const trial = AutoMovieCompiler.createJobTrial();
    const events: string[] = [];
    const db = createDatabase({
      ...(metered && { trial: () => trial }),
      observe(event) { events.push(event.type + "/" + event.name); },
    });
    let selections = 0;
    let labels = 0;
    const selected = query(db, "selected", (context, id) => {
      ++selections;
      return nameOf(context, nameOf(context, id)!)!;
    });
    const label = query(db, "label", (context, id) => {
      ++labels;
      return selected(context, id).toUpperCase();
    });
    const phases: string[][] = [];
    try {
      assert.ok(db.submit("", [...ids.map((id) => sequence(id, "left")),
        sequence("left", "red"), sequence("right", "red")]).success);
      for (const [phase, change, answer, reads, formats] of [
        ["cold", [], "RED", count, count],
        ["warm", [], "RED", 0, 0],
        ["equal", ids.map((id) => sequence(id, "right")), "RED", count, 0],
        ["unused", [sequence("left", "green")], "RED", 0, 0],
        ["edit", [sequence("right", "blue")], "BLUE", count, count],
        ["undo", [sequence("right", "red")], "RED", count, count],
      ] as const) {
        selections = labels = 0;
        if (change.length) assert.ok(db.submit("", { update: change }).success);
        for (const [index, id] of ids.entries()) {
          const actual = read(db, (context) => label(context, id));
          assert.equal(actual, answer, phase);
          assert.equal(actual, controls[phase][index], phase);
        }
        assert.deepEqual([selections, labels], [reads, formats], phase);
        phases.push(events.splice(0));
        const usage = trial.usage();
        assert.deepEqual([usage.live, usage.reserved, usage.exceeded], [0, 0, null], phase);
      }
      if (metered) {
        const usage = trial.usage();
        assert.ok(usage.spent.dependencies >= count * 2);
        assert.ok(usage.allocated >= 8 * count * 2);
        assert.ok(usage.peak.retained >= db.store.bytes && db.store.bytes > 0);
      }
    } finally {
      db.close();
    }
    assert.deepEqual([db.store.records.size, db.store.charges.size, db.store.bytes], [0, 0, 0]);
    return phases;
  };
  assert.deepEqual(run(true), run(false));
});

test("another source with an equal answer is read from then on, and the reader stays", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  db.submit("", [sequence("selector", "left"), sequence("left", "red"), sequence("right", "red")]);
  const selected: ReturnType<typeof query<string>> = query(db, "selected", (context, id) => nameOf(context, nameOf(context, id)!)!);
  const label: ReturnType<typeof query<string>> = query(db, "label", (context, id) => selected(context, id).toUpperCase());
  function check(expected: string, runs: readonly string[]): void {
    assert.equal(read(db, (context) => label(context, "selector")), expected);
    assert.deepEqual(names.splice(0), runs);
  }
  check("RED", ["label", "selected"]);
  db.submit("", { update: [sequence("selector", "right")] });
  check("RED", ["selected"]);
  db.submit("", { update: [sequence("left", "green")] });
  check("RED", []);
  db.submit("", { update: [sequence("right", "blue")] });
  check("BLUE", ["selected", "label"]);
  check("BLUE", []);
});

test("a nearer declaration of a name is found when it comes, and lost when it goes", (): void => {
  const db: IDatabase = createDatabase();
  const outer: IAutoMovieShot = shot("inner", "parent");
  const root: IAutoMovieSequence = sequence("outer");
  const lookup: ReturnType<typeof query<string | null | undefined>> = query(db, "resolve", (context, id) =>
    (context.member("shot", id, [root, { type: "play", id: "use" }])
      ?? context.member("shot", id))?.field("name")?.value);
  const nested: IAutoMovieSequence = { ...root, entries: [play("use", shot("inner", "local"))] };
  for (const node of [root, nested, root]) {
    db.submit("", [node, outer]);
    assert.equal(read(db, (context) => lookup(context, "inner")), node === root ? "parent" : "local");
  }
});

test("the keys of a map stand in one order for the computation and for its reader", (): void => {
  const db: IDatabase = createDatabase();
  let executions: number = 0;
  const call: ReturnType<typeof db.register<Map<number, string>, readonly Map<number, string>[], never>> =
    db.register<Map<number, string>, readonly Map<number, string>[], never>({
      name: "map",
      execute(_context, key) {
        ++executions;
        assert.deepEqual([...key.input.keys()], [2, 10]);
        return { success: true, value: [new Map([...key.input].reverse())] };
      },
    });
  const input: Map<number, string> = new Map([[10, "ten"], [2, "two"]]);
  for (const map of [input, new Map([...input].reverse())]) {
    const result: ReturnType<typeof call> = read(db, (context) => call(context, { input: map }));
    assert.ok(result.success);
    assert.deepEqual([...result.value[0]!.keys()], [2, 10]);
    result.value[0]!.clear();
  }
  assert.equal(executions, 1);
  assert.deepEqual([...input.keys()], [10, 2]);
});

test("a foreign or finished context, a handle that escapes, a write and a second name are refused", (): void => {
  const db: IDatabase = createDatabase();
  const other: IDatabase = createDatabase();
  db.submit("", [sequence("x")]);
  let count: number = 0;
  const definition: IAutoMovieCompilerRegistry.IDefinition<string, number, never> = {
    name: "guarded", execute: () => ({ success: true, value: ++count }),
  };
  const fetch: ReturnType<typeof db.register<string, number, never>> = db.register(definition);
  db.register(definition);
  assert.throws(() => db.register({ ...definition }), /Duplicate/);
  function access(context: IAutoMovieCompilerQueryContext): void {
    fetch(context, { input: "test" });
  }
  assert.throws(() => read(other, access), /Foreign/);
  let later: () => void = () => assert.fail();
  let expired: () => void = () => assert.fail();
  read(db, (context) => {
    const field: IAutoMovieCompilerQueryContext.IField<IAutoMovieSequence["entries"]> =
      context.member("sequence", "x")!.field("entries")!;
    later = (): void => access(context);
    expired = (): void => {
      void field.value;
    };
  });
  assert.throws(later, /expired/);
  assert.throws(expired, /Expired/);
  assert.equal(count, 0);
  const leak: ReturnType<typeof query<object>> = query(db, "leak", (context) => ({ nested: [context.member("sequence", "x")] }));
  assert.throws(() => read(db, (context) => leak(context, "")), /handle/);
  const write: ReturnType<typeof query<ReturnType<IDatabase["submit"]>>> = query(db, "write", () => db.submit("", []));
  assert.throws(() => read(db, (context) => write(context, "")), /transaction/);
  read(db, access);
  assert.equal(count, 1);
});

test("a request inside a computation writes down its reads for it, also for a runtime object", (): void => {
  const { db, names }: ReturnType<typeof observed> = observed();
  assert.ok(db.submit("", [sequence("a", "first"), sequence("b", "other")]).success);
  const binding: ReturnType<IDatabase["bind"]> = db.bind("", []);
  const inner: ReturnType<typeof query<string>> = query(db, "inner", (context, id) => nameOf(context, id) ?? "");
  const compiled = db.register<string, { readonly read: () => string }, never>({
    name: "compiled", opaque: true,
    execute(_context, { input }) {
      const nested = binding({}, (context) => ({ success: true as const, value: inner(context, input) }));
      assert.ok(nested.success);
      const label: string = nested.value;
      return { success: true, value: { read: () => `handle:${label}` } };
    },
  });
  function fetch(id: string): string {
    const result = binding({}, (context) => compiled(context, { input: id }));
    assert.ok(result.success);
    return result.value.read();
  }
  for (let i: number = 0; i < 2; ++i) assert.equal(fetch("a"), "handle:first");
  assert.ok(db.submit("", { update: [sequence("b", "changed")] }).success);
  assert.equal(fetch("a"), "handle:first");
  assert.deepEqual(names.splice(0), ["compiled", "inner"]);
  assert.ok(db.submit("", { update: [sequence("a", "second")] }).success);
  assert.equal(fetch("a"), "handle:second");
  assert.deepEqual(names, ["inner", "compiled"]);
});

test("a computation cannot read another entry", (): void => {
  const db: IDatabase = createDatabase();
  const elsewhere: ReturnType<IDatabase["bind"]> = db.bind("elsewhere", []);
  const spy: ReturnType<typeof query<number>> = query(db, "spy", () => {
    elsewhere({}, () => ({ success: true, value: 1 }));
    return 1;
  });
  assert.throws(() => read(db, (context) => spy(context, "")), /own request/);
  // The operation of a request is no computation, so it may.
  assert.ok(read(db, () => elsewhere({}, () => ({ success: true, value: 1 }))).success);
});

test("an input is known by its content, whether its parts are kept answers or not", (): void => {
  const wraps: readonly ((part: object) => unknown)[] = [(part) => part, (part) => ({ list: [part, part] })];
  for (const [size, wrap] of [2, 4096].flatMap((one) => wraps.map((other) => [one, other] as const))) {
    const { db, names }: ReturnType<typeof observed> = observed();
    const make = db.register<number, { readonly rows: Float64Array }, never>({
      name: "make", execute: (_context, { input }) => ({ success: true, value: { rows: new Float64Array(input) } }),
    });
    const probe = db.register<unknown, number, never>({
      name: "probe", execute: () => ({ success: true, value: 1 }),
    });
    // Only a computation meets the kept answer itself. A caller from outside gets a copy.
    const both: ReturnType<typeof query<number>> = query(db, "both", (context) => {
      const made = make(context, { input: size });
      assert.ok(made.success);
      assert.ok(db.store.kept.has(made.value));
      probe(context, { input: wrap(made.value) });
      probe(context, { input: wrap({ rows: new Float64Array(size) }) });
      return 1;
    });
    read(db, (context) => both(context, ""));
    assert.deepEqual(names, ["both", "make", "probe"]);
    const other: Float64Array = new Float64Array(size);
    other[size - 1] = 1;
    read(db, (context) => probe(context, { input: wrap({ rows: other }) }));
    assert.deepEqual(names, ["both", "make", "probe", "probe"]);
    db.close();
  }
});

test("inputs of every scalar type are told apart, and what is no data is refused", (): void => {
  const db: IDatabase = createDatabase();
  let calls: number = 0;
  const probe = db.register<unknown, number, never>({
    name: "probe", execute: () => ({ success: true, value: ++calls }),
  });
  const inputs: readonly unknown[] = [
    undefined, null, false, true, 0, -0, Infinity, -Infinity, 42,
    "", "0", "undefined", "null", "boolean:true", "number:0", "string:abc", "content:sha256:00", 0n, 42n,
    "x".repeat(200), { id: 1 }, ["a"],
  ];
  const seen: Set<number> = new Set();
  for (const input of inputs) {
    const [first, second] = [0, 1].map(() => read(db, (context) => probe(context, { input })));
    assert.ok(first!.success && second!.success);
    assert.equal(second!.value, first!.value);
    seen.add(first!.value);
  }
  assert.equal(seen.size, inputs.length);
  assert.equal(calls, inputs.length);
  for (const input of [(): number => 1, Symbol("k")])
    assert.throws(() => read(db, (context) => probe(context, { input })), /function or symbol/);
});

test("close resets weak handle, verified-plain, immutable and identity tables", (): void => {
  const db: IDatabase = createDatabase();
  assert.ok(db.submit("", [{ ...box(2), id: "b" }]).success);
  const root = [...db.snapshot("")!.roots.values()][0]!;
  const pin: ISourcePin = db.pin("");
  const make = db.register<string, readonly { readonly x: number }[], never>({
    name: "weak.cleanup",
    frozen: true,
    execute: (context, { input }) => ({
      success: true,
      value: Array.from(
        { length: 24 },
        (_, i) => ({ x: i + (context.member("model", input) ? 1 : 0) }),
      ),
    }),
  });
  const answer = read(db, (context) => make(context, { input: "b" }));
  assert.ok(answer.success);
  const kept = [...db.store.kept.keys()][0]!;
  assert.equal(db.store.handles.has(pin), true);
  assert.equal(db.store.immutable.has(kept), true);
  assert.equal(db.store.verifiedPlain.has(kept), true);
  assert.ok(db.store.identities.has(root.node));

  db.close();
  assert.equal(db.store.handles.has(pin), false);
  assert.equal(db.store.immutable.has(kept), false);
  assert.equal(db.store.verifiedPlain.has(kept), false);
  assert.equal(db.store.identities.has(root.node), false);
  assert.equal(db.store.nextIdentity, 0);
});

test.each([16, 32])("keepOwned skips inputHolds checks on %i untouched records while evicting invalidated records", (count): void => {
  const db: IDatabase = createDatabase();
  try {
    const ids: readonly string[] = Array.from({ length: count }, (_, i) => `m-${i}`);
    assert.ok(db.submit("", ids.map((id, i) => ({ ...box(i + 1), id }))).success);
    const widthOf = query(db, "widthOf", (context, id) =>
      context.member("model", id)?.child("parts")?.child(0)?.child("shape")?.value,
    );
    for (const id of ids) assert.ok(read(db, (context) => widthOf(context, id)));

    // Edit only m-0; untouched m-1..m-(N-1) keep exact IMember identity in the new forest.
    assert.ok(db.submit("", { update: [{ ...box(99), id: "m-0" }] }).success);
    const forest = db.snapshot("")!;
    const key = collectionKey("model");
    const group = forest.collections.get(key)!;
    let untouchedFieldLookups: number = 0;
    for (let i: number = 1; i < count; ++i) {
      const member = group.members.get(ids[i]!)!;
      const originalGet = member.fields.get.bind(member.fields);
      member.fields.get = ((name: string) => {
        ++untouchedFieldLookups;
        return originalGet(name);
      }) as typeof member.fields.get;
    }
    const evicted: string[] = [];
    db.store.editions = { before: db.store.requests, present: db.store.requests };
    keepOwned(db.store, () => [forest], (record) => evicted.push(String(record.key.input)));
    assert.equal(untouchedFieldLookups, 0);
    assert.deepEqual(evicted, ["m-0"]);
  } finally {
    db.close();
  }
});

test.each([16, 32])("deduplicates %i repeated input reads within one query while preserving presence-before-value order", (count): void => {
  const { db, names } = observed();
  try {
    assert.ok(db.submit("", [box(1), sequence("gate", "open")]).success);
    const repeated = query(db, "repeated", (context) => {
      let total: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const m = context.member("model", "box");
        const p = m?.child("parts");
        const val = p?.value;
        total += Array.isArray(val) ? val.length : 0;
        m?.digest?.();
        context.index("model");
      }
      return total;
    });
    assert.equal(read(db, (context) => repeated(context, "")), count);
    // Only 4 unique input edges: member presence, parts value, member digest value, index("model").
    assert.equal(recordOf(db, "repeated").edges.length, 4);

    // Positive control: presence -> other read -> value keeps exact order so `other` stays ahead of `value`.
    let partsReads: number = 0;
    const ordered = query(db, "ordered", (context) => {
      const p = context.member("model", "box")?.child("parts");
      const gate = context.member("sequence", "gate")?.field("name")?.value;
      if (gate === "closed") return -1;
      ++partsReads;
      return Array.isArray(p?.value) ? p.value.length : 0;
    });
    assert.equal(read(db, (context) => ordered(context, "")), 1);
    assert.equal(partsReads, 1);
    const edgeKinds = recordOf(db, "ordered").edges.map((e) =>
      e.type === "input" ? `${e.collection}:${e.path.join(".")}:${e.mode}` : "record",
    );
    assert.deepEqual(edgeKinds, [
      "5:model::presence",
      "5:model:parts:presence",
      "8:sequence::presence",
      "8:sequence:name:value",
      "5:model:parts:value",
    ]);
    names.length = 0;
    assert.ok(db.submit("", { update: [sequence("gate", "closed")] }).success);
    assert.equal(read(db, (context) => ordered(context, "")), -1);
    assert.deepEqual(names, ["ordered"]);
    assert.equal(partsReads, 1);
  } finally {
    db.close();
  }
});

test("equal inline overlay keeps outer base dependencies across both read orders, removal, index, digest and cold restore (#8695)", async (): Promise<void> => {
  const identity = () => ({
    productionDigest: "p",
    compilerDigest: "c",
    runtime: "node",
    platform: "any",
    architecture: "any",
  });
  const open = () => {
    const db: IDatabase = createDatabase({ identity });
    const runs: string[] = [];
    const binding = db.bind("", []);
    const readBoth = (name: string, localFirst: boolean) =>
      query(db, name, (context) => {
        runs.push(name);
        const readLocal = () => {
          const res = binding({ local: sequence("x", "A") }, (inner) => ({
            success: true,
            value: {
              name: inner.member("sequence", "x")?.field("name")?.value ?? null,
              digest: inner.member("sequence", "x")?.digest?.() ?? null,
            },
          }));
          assert.ok(res.success);
          return res.value;
        };
        const readBase = () => ({
          name: context.member("sequence", "x")?.field("name")?.value ?? null,
          ids: context.index("sequence").map((m) => m.id),
          digest: context.member("sequence", "x")?.digest?.() ?? null,
        });
        return localFirst
          ? { local: readLocal(), base: readBase() }
          : { base: readBase(), local: readLocal() };
      });
    const readIndexBoth = query(db, "indexBoth", (context) => {
      const localIds = binding({ local: sequence("x", "A") }, (inner) => ({
        success: true,
        value: inner.index("sequence").map((m) => m.id),
      }));
      assert.ok(localIds.success);
      return {
        localIds: localIds.value,
        baseIds: context.index("sequence").map((m) => m.id),
      };
    });
    return {
      db,
      runs,
      localFirst: readBoth("localFirst", true),
      baseFirst: readBoth("baseFirst", false),
      indexBoth: readIndexBoth,
    };
  };

  const s1 = open();
  const s2 = open();
  const storage = createStorage();
  try {
    assert.ok(s1.db.submit("", [sequence("x", "A")]).success);
    const firstL = read(s1.db, (c) => s1.localFirst(c, ""));
    const firstB = read(s1.db, (c) => s1.baseFirst(c, ""));
    const firstIdx = read(s1.db, (c) => s1.indexBoth(c, ""));
    assert.deepEqual([firstL.local.name, firstL.base.name], ["A", "A"]);
    assert.deepEqual([firstB.local.name, firstB.base.name], ["A", "A"]);
    assert.deepEqual(firstIdx, { localIds: ["x"], baseIds: ["x"] });

    // Edit base x from "A" to "B": both orders must recompute and see ["A", "B"].
    assert.ok(s1.db.submit("", { update: [sequence("x", "B")] }).success);
    const nextL = read(s1.db, (c) => s1.localFirst(c, ""));
    const nextB = read(s1.db, (c) => s1.baseFirst(c, ""));
    assert.deepEqual([nextL.local.name, nextL.base.name], ["A", "B"]);
    assert.deepEqual([nextB.local.name, nextB.base.name], ["A", "B"]);
    assert.notEqual(nextL.base.digest, nextL.local.digest);
    assert.notEqual(nextB.base.digest, nextB.local.digest);

    // Archive and restore in a cold session at base="B" with zero fresh executions.
    const kept = await keepResult({
      store: s1.db.store,
      identity,
      entry: "",
      segments: [],
      look: () => s1.db.snapshot("") ?? null,
      request: {
        key: "overlay-local-first",
        run: () => ({ success: true, value: read(s1.db, (c) => s1.localFirst(c, "")) }),
      },
      storage,
    });
    assert.ok(kept.success);
    assert.ok(s2.db.submit("", [sequence("x", "B")]).success);
    const restored = await keepResult({
      store: s2.db.store,
      identity,
      entry: "",
      segments: [],
      look: () => s2.db.snapshot("") ?? null,
      request: {
        key: "overlay-local-first",
        run: () => ({ success: true, value: read(s2.db, (c) => s2.localFirst(c, "")) }),
      },
      storage,
    });
    assert.ok(restored.success);
    assert.equal(restored.value.type, "restored");
    assert.deepEqual([restored.value.value.local.name, restored.value.value.base.name], ["A", "B"]);
    assert.deepEqual(s2.runs, []);

    // Removing base x must invalidate all queries (base becomes null and base index becomes empty, while local overlay keeps "x").
    assert.ok(s1.db.submit("", { remove: [{ type: "sequence", id: "x" }] }).success);
    const afterRemoveL = read(s1.db, (c) => s1.localFirst(c, ""));
    const afterRemoveB = read(s1.db, (c) => s1.baseFirst(c, ""));
    const afterRemoveIdx = read(s1.db, (c) => s1.indexBoth(c, ""));
    assert.deepEqual([afterRemoveL.local.name, afterRemoveL.base.name], ["A", null]);
    assert.deepEqual(afterRemoveL.base.ids, []);
    assert.deepEqual([afterRemoveB.local.name, afterRemoveB.base.name], ["A", null]);
    assert.deepEqual(afterRemoveB.base.ids, []);
    assert.deepEqual(afterRemoveIdx, { localIds: ["x"], baseIds: [] });
  } finally {
    s1.db.close();
    s2.db.close();
  }
});

test("distinct literal field names and nested paths never collide in input deduplication (#8696)", (): void => {
  const db: IDatabase = createDatabase();
  try {
    const decl = (literal: number, nested: number | undefined): IAutoMovieDeclaration => ({
      ...sequence("clash", "v"),
      "1:a/s:1:b": literal,
      a: nested === undefined ? {} : { b: nested },
    } as IAutoMovieDeclaration);
    const sum = query(db, "clash.sum", (context) => {
      const m = context.member("sequence", "clash") as unknown as {
        readonly child: (k: string) => {
          readonly value: unknown;
          readonly child: (k: string) => { readonly value: unknown } | undefined;
        } | undefined;
      } | undefined;
      const lit = Number(m?.child("1:a/s:1:b")?.value ?? 0);
      const nested = Number(m?.child("a")?.child("b")?.value ?? 0);
      return lit + nested;
    });

    assert.ok(db.submit("", [decl(1, 2)]).success);
    assert.equal(read(db, (c) => sum(c, "")), 3);

    // Changing only nested a.b must invalidate and recompute 1 + 3 = 4.
    assert.ok(db.submit("", { update: [decl(1, 3)] }).success);
    assert.equal(read(db, (c) => sum(c, "")), 4);

    // Formerly missing child a.b appearing later must also invalidate cleanly.
    assert.ok(db.submit("", { update: [decl(1, undefined)] }).success);
    assert.equal(read(db, (c) => sum(c, "")), 1);
    assert.ok(db.submit("", { update: [decl(1, 5)] }).success);
    assert.equal(read(db, (c) => sum(c, "")), 6);
  } finally {
    db.close();
  }
});

test("retained declaration rejection surfaces on live dependent reads, keep/restore, and omitted-row admission while sparing pins, siblings, and clean repair (#8732)", async (): Promise<void> => {
  const storage = createStorage();
  const identity = () => ({
    productionDigest: "p",
    compilerDigest: "p0-retained-rejection",
    runtime: "r",
    platform: "p",
    architecture: "a",
  });
  const baseTarget = sequence("target", "accepted");
  const sibling = sequence("sibling", "steady");
  const badLocation = { file: "bad.ts", line: 7, column: 2 } as const;
  const rejectedTarget = {
    ...baseTarget,
    name: "broken",
    location: badLocation,
    extra: (): void => {},
  } as unknown as IAutoMovieDeclaration;

  const openSession = () => {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    const leaf = query(db, "p0.leaf", (context, id: string) => {
      runs.push(`leaf:${id}`);
      return context.member("sequence", id)?.field("name")?.value ?? null;
    });
    const dependent = query(db, "p0.dependent", (context) => {
      runs.push("dependent");
      // Read the same retained root twice through leaf + direct member to prove single deduplicated error.
      const a = leaf(context, "target");
      const b = context.member("sequence", "target")?.field("name")?.value ?? null;
      return `${a}:${b}`;
    });
    const unrelated = query(db, "p0.unrelated", (context) => {
      runs.push("unrelated");
      return leaf(context, "sibling");
    });
    const askDependent = (pin?: ISourcePin) =>
      db.bind(pin ?? "", [])<string, never, string | null>({}, (context) => ({
        success: true,
        value: dependent(context, ""),
      }));
    const askUnrelated = (pin?: ISourcePin) =>
      db.bind(pin ?? "", [])<string | null, never, string | null>({}, (context) => ({
        success: true,
        value: unrelated(context, ""),
      }));
    return { db, runs, dependent, askDependent, askUnrelated };
  };

  const live = openSession();
  const cold = openSession();
  const cleanReload = openSession();
  let pin: ISourcePin | undefined;
  try {
    assert.ok(live.db.submit("", [baseTarget, sibling]).success);
    const revBefore: number = live.db.snapshot("")!.revision;
    assert.equal(revBefore, 1);
    const warmDep = live.askDependent();
    const warmSib = live.askUnrelated();
    assert.deepEqual(warmDep, { success: true, value: "accepted:accepted" });
    assert.deepEqual(warmSib, { success: true, value: "steady" });
    pin = live.db.pin("");

    // Reject replacement of `target` with a function at bad.ts:7:2.
    live.runs.length = 0;
    const rejected = live.db.submit("", [rejectedTarget, sibling]);
    assert.ok(!rejected.success);
    assert.equal(live.db.snapshot("")!.revision, revBefore);
    assert.equal(rejected.errors.length, 1);
    assert.equal(rejected.errors[0]!.kind, "function");
    assert.deepEqual(rejected.errors[0]!.sources, [badLocation]);

    // Dependent answer returns usable old value WITH exactly one located error and ZERO recomputation.
    const liveDepAfter = live.askDependent();
    assert.ok(!liveDepAfter.success);
    assert.equal(liveDepAfter.value, "accepted:accepted");
    assert.equal(liveDepAfter.errors.length, 1);
    assert.equal(liveDepAfter.errors[0]!.kind, "function");
    assert.deepEqual(liveDepAfter.errors[0]!.sources, [badLocation]);
    assert.deepEqual(live.runs, []);

    // Cold replay of identical acceptance + rejection matches live dependent answer verbatim.
    assert.ok(cold.db.submit("", [baseTarget, sibling]).success);
    assert.ok(!cold.db.submit("", [rejectedTarget, sibling]).success);
    const coldDepAfter = cold.askDependent();
    assert.deepEqual(liveDepAfter, coldDepAfter);

    // Unaffected sibling and pre-edit pin stay completely clean with zero recomputation.
    assert.deepEqual(live.askUnrelated(), { success: true, value: "steady" });
    assert.deepEqual(live.askDependent(pin), { success: true, value: "accepted:accepted" });
    assert.deepEqual(live.runs, []);

    // Clean inline overlay shadowing `target` does not inherit the base rejection.
    const inlineClean = live.db.bind("", [baseTarget])<string, never, string | null>(
      {},
      (context) => ({ success: true, value: live.dependent(context, "") }),
    );
    assert.deepEqual(inlineClean, { success: true, value: "accepted:accepted" });

    // Keep/restore across sessions preserves usable value + located rejection, with zero runs on cold restore.
    const keptLive = await keepResult({
      store: live.db.store,
      entry: "",
      segments: [],
      look: () => live.db.snapshot("") ?? null,
      storage,
      identity,
      request: { key: "p0-dep", run: () => live.askDependent() },
    });
    assert.ok(!keptLive.success && keptLive.value !== null);
    assert.equal(keptLive.value.type, "rebuilt");
    assert.equal(keptLive.value.value, "accepted:accepted");
    assert.equal(keptLive.errors.length, 1);
    assert.equal(keptLive.errors[0]!.kind, "function");
    assert.deepEqual(keptLive.errors[0]!.sources, [badLocation]);

    const restoredCold = openSession();
    try {
      assert.ok(restoredCold.db.submit("", [baseTarget, sibling]).success);
      assert.ok(!restoredCold.db.submit("", [rejectedTarget, sibling]).success);
      const keptCold = await keepResult({
        store: restoredCold.db.store,
        entry: "",
        segments: [],
        look: () => restoredCold.db.snapshot("") ?? null,
        storage,
        identity,
        request: { key: "p0-dep", run: () => restoredCold.askDependent() },
      });
      assert.ok(!keptCold.success && keptCold.value !== null);
      assert.equal(keptCold.value.type, "restored");
      assert.equal(keptCold.value.value, "accepted:accepted");
      assert.deepEqual(keptCold.errors, keptLive.errors);
      assert.deepEqual(restoredCold.runs, []);
    } finally {
      restoredCold.db.close();
    }

    // Clean repair with identical accepted bytes clears rejection with zero recomputation and identical archive bytes.
    live.runs.length = 0;
    const repaired = live.db.submit("", [baseTarget, sibling]);
    assert.ok(repaired.success);
    assert.equal(repaired.value, true);
    assert.equal(live.db.snapshot("")!.revision, revBefore);
    assert.deepEqual(live.askDependent(), { success: true, value: "accepted:accepted" });
    assert.deepEqual(live.runs, []);

    assert.ok(cleanReload.db.submit("", [baseTarget, sibling]).success);
    const keptRepaired = await keepResult({
      store: cleanReload.db.store,
      entry: "",
      segments: [],
      look: () => cleanReload.db.snapshot("") ?? null,
      storage,
      identity,
      request: { key: "p0-dep", run: () => cleanReload.askDependent() },
    });
    assert.ok(keptRepaired.success);
    assert.equal(keptRepaired.value.type, "restored");
    assert.equal(keptRepaired.value.value, "accepted:accepted");
    assert.deepEqual(cleanReload.runs, []);

    // Omitted invalid row (soft admission `told`) also marks dependent reads until repaired.
    const partialEnv = {
      type: "environment",
      id: "yard",
      location: { file: "yard.ts", line: 3, column: 1 },
      entries: [{ type: "place" }, { type: "place", id: "stop" }],
    } as unknown as IAutoMovieDeclaration;
    const cleanEnv = {
      type: "environment",
      id: "yard",
      location: { file: "yard.ts", line: 3, column: 1 },
      entries: [{ type: "place", id: "stop" }],
    } as unknown as IAutoMovieDeclaration;
    const envIds = query(live.db, "p0.envIds", (context) => {
      const entries = context.member("environment", "yard")?.field("entries")?.value as
        | readonly { readonly id: string }[]
        | undefined;
      return entries?.map(({ id }) => id) ?? [];
    });
    const submittedPartial = live.db.submit("", [partialEnv, sibling]);
    assert.ok(!submittedPartial.success);
    const partialRead = live.db.bind("", [])<readonly string[], never, readonly string[] | null>(
      {},
      (context) => ({ success: true, value: envIds(context, "") }),
    );
    assert.ok(!partialRead.success);
    assert.deepEqual(partialRead.value, ["stop"]);
    assert.deepEqual(partialRead.errors.map(({ kind, path }) => [kind, path]), [["range", "$[0].entries[0].id"]]);
    assert.deepEqual(live.askUnrelated(), { success: true, value: "steady" });
    assert.ok(live.db.submit("", [cleanEnv, sibling]).success);
    assert.deepEqual(
      live.db.bind("", [])<readonly string[], never, readonly string[] | null>(
        {},
        (context) => ({ success: true, value: envIds(context, "") }),
      ),
      {
        success: true,
        value: ["stop"],
      },
    );
  } finally {
    pin?.release();
    live.db.close();
    cold.db.close();
    cleanReload.db.close();
  }
});

test.each(["exact", "short", "unknown"])("a frozen trial guards aggregate owner index retention, %s", (mode) => {
  let active: ReturnType<typeof AutoMovieCompiler.createJobTrial> | undefined;
  const db = createDatabase({ trial: () => active });
  try {
    assert.ok(db.submit("", [sequence("a", "A"), sequence("b", "B")]).success);
    const lookup = query(db, "indexed-name", (context, id) =>
      context.member("sequence", id)?.field("name")?.value);
    const names = () => read(db, (context) => [lookup(context, "a"), lookup(context, "b")]);
    assert.deepEqual(names(), ["A", "B"]);
    const { store } = db;
    const forest = db.snapshot("")!;
    assert.equal(store.records.size, 2);
    const local = db.memory().inputs + db.memory().retained;
    const index = 24 + 2 * 40 + 2 * 24;
    const other = 500;
    const trial = AutoMovieCompiler.createJobTrial({
      retained: local + other + index - Number(mode === "short"),
    }, "bounded");
    trial.sample("retained", other, {});
    const { wouldExceedRetained, ...methods } = trial;
    const probes: number[] = [];
    active = Object.freeze({
      ...methods,
      ...(mode !== "unknown" && {
        wouldExceedRetained(owner: object | undefined, projected: number) {
          probes.push(projected);
          return wouldExceedRetained!(owner, projected);
        },
      }),
    });
    read(db, () => indexOwners(store, () => [forest]));
    assert.deepEqual(probes, mode === "unknown" ? [] : [local + index]);
    assert.equal(store.ownerIndex !== undefined, mode === "exact");
    assert.equal(trial.usage().exceeded, null);
    assert.equal(trial.usage().live, 0);
    active = undefined;
    assert.ok(db.submit("", { update: [sequence("a", "new")] }).success);
    assert.deepEqual(names(), ["new", "B"]);
  } finally {
    db.close();
  }
});
