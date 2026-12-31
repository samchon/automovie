import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { box } from "../test/box";
import { read } from "../test/read";
import { createDatabase } from "./createDatabase";
import { collectionKey } from "./inputs/collectionKey";
import { releaseRecord } from "./releaseRecord";
import { versionOf } from "./versionOf";

test.each([false, true])("one input access supplies identity, address and live hints (projection %s)", (projected) => {
  const db = createDatabase();
  try {
    const inputs: number[] = [];
    const registration: string[] = [];
    const query = db.register<number, number, never>({
      get name() { registration.push("name"); return "one.input"; },
      get identity() { registration.push("identity"); return (value: number) => String(value); },
      ...(projected && { key: (value: number) => value }),
      execute(_, { input }) {
        inputs.push(input);
        return { success: true, value: input };
      },
    });
    let reads = 0;
    const key = { get input() { return ++reads; } };
    const first = read(db, (context) => query(context, key));
    const retained = read(db, (context) => query(context, { input: 1 }));
    assert.deepEqual(first, { success: true, value: 1 });
    assert.deepEqual(retained, first);
    assert.deepEqual([reads, inputs, db.store.records.size], [1, [1], 1]);
    assert.deepEqual(registration, ["name", "identity"]);
  } finally {
    db.close();
  }
});

test("an alternating getter cannot put the snapshot of one unit under another unit", () => {
  const db = createDatabase();
  try {
    const calls: string[] = [];
    const query = db.register<{ id: string }, string, never>({
      name: "alternating.unit",
      identity: ({ id }) => id,
      execute(_, { input }) {
        calls.push(input.id);
        return { success: true, value: input.id };
      },
    });
    let reads = 0;
    const unstable = { get id() { return ++reads === 2 ? "B" : "A"; } };
    const ask = (input: { id: string }) => read(db, (context) => query(context, { input }));
    assert.throws(() => ask(unstable), /Unstable getter/u);
    assert.deepEqual(calls, []);
    assert.equal(db.store.records.size, 0);
    for (const id of ["B", "A", "B", "A"])
      assert.deepEqual(ask({ id }), { success: true, value: id });
    assert.deepEqual(calls, ["B", "A"]);
  } finally {
    db.close();
  }
});

interface IPrepared {
  readonly shared: { readonly data: Float64Array };
  readonly own: Float64Array;
}

test.each([[8, 0], [16, 0], [8, 2]] as const)("indexing %i levels and %i siblings keeps one edge per child across independent releases", (depth, siblings) => {
  const db = createDatabase();
  const { store } = db;
  const leaf = Object.freeze(new Array<number>(160).fill(0.25));
  assert.ok(AutoMovieGeometryPlainContentOperations.encodePlainContent(leaf).bytes.length >= AutoMovieGeometryPlainContentOperations.PLAIN_LARGE);
  const chain = Array.from({ length: depth }).reduce<object>(
    (child) => Object.freeze({ child }), leaf,
  );
  const branch = Object.freeze(siblings === 0 ? { child: chain } : [
    chain, ...Array.from({ length: siblings }, (_, i) => Object.freeze(new Array<number>(160).fill(i + 0.5))),
  ]);
  const roots = [{ a: chain }, { b: branch, c: chain }, { d: branch }];
  const prepare = db.register<number, object, never>({
    name: "nested", frozen: true,
    execute: (_, { input }) => ({ success: true, value: roots[input]! }),
  });
  const parts = store.partDigests;
  const get = parts.get;
  try {
    const counts: number[][] = [];
    const records = roots.map((root, index) => {
      const answer = read(db, (context) => prepare(context, { input: index }));
      assert.ok(answer.success);
      const kept = store.kept.get(answer.value)!;
      assert.ok(kept.named.length > 0);
      let probes = 0;
      parts.get = function (item) {
        ++probes;
        return get.call(this, item);
      };
      const version = versionOf({ root: answer.value }, store);
      parts.get = get;
      const encoded = AutoMovieGeometryPlainContentOperations.encodePlainContent({ root }, undefined, new Map());
      assert.equal(version, `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes)}`);
      counts.push([probes, [...parts.values()].reduce((n, part) => n + part.inner.length, 0)]);
      return [...store.records.values()].find((record) => record.key.input === index)!;
    });
    const owners = [parts.get(leaf)?.references];
    for (const record of records) {
      releaseRecord(store, record);
      owners.push(parts.get(leaf)?.references);
    }
    assert.equal(parts.size, 0);
    const size = depth + 2 + siblings;
    assert.deepEqual({ counts, owners }, {
      counts: [[depth + 1, depth], [size, size - 1], [size, size - 1]],
      owners: [3, 2, 1, undefined],
    });
  } finally {
    parts.get = get;
    db.close();
  }
});

test("a kept answer is encoded once for all inputs that hold it, and a copy of it each time", (): void => {
  const db = createDatabase();
  try {
    const prepare = db.register<null, Float64Array, never>({
      name: "prepare", execute: () => ({ success: true, value: Float64Array.from({ length: 200 }, (_, i) => i) }),
    });
    const consume = db.register<{ readonly data: Float64Array; readonly step: number }, number, never>({
      name: "consume", execute: (_context, { input }) => ({ success: true, value: input.data[0]! + input.step }),
    });
    // Only a query sees kept answers. A request is given a copy.
    const check = db.register<null, readonly (number | null)[], never>({
      name: "check",
      execute(context) {
        const { value: kept } = prepare(context, { input: null });
        assert.ok(kept !== null);
        const copy = kept.slice();
        const ask = (): readonly (number | null)[] => [kept, copy].map((data) => consume(context, { input: { data, step: 1 } }).value);
        assert.deepEqual(ask(), [1, 1]);
        // Nobody writes to a kept answer. A write shows here who reads the bytes again.
        for (const data of [kept, copy]) data[0] = 10;
        return { success: true, value: ask() };
      },
    });
    assert.deepEqual(read(db, (context) => check(context, { input: null })).value, [1, 11]);
  } finally {
    db.close();
  }
});

/**
 * A small answer is written in full in each input, down to the buffer in its innermost part. Whoever
 * encodes a part asks first whether it is known, so the questions count the parts that are encoded.
 */
test("a small answer is encoded once down to its last level, for all inputs that hold it", (): void => {
  interface INest { readonly inner?: INest; readonly data?: Float64Array }
  const DEPTH: number = 8;
  const db = createDatabase();
  const { kept, partDigests } = db.store;
  const get = kept.get;
  try {
    const prepare = db.register<number, INest, never>({
      name: "prepare",
      execute: (_context, { input }) => ({
        success: true,
        value: Array.from({ length: DEPTH }).reduce<INest>((inner) => ({ inner }), { data: new Float64Array(200).fill(input) }),
      }),
    });
    const consume = db.register<{ readonly nest: INest; readonly step: number }, number, never>({
      name: "consume", execute: (_context, { input }) => ({ success: true, value: input.step }),
    });
    const check = db.register<null, null, never>({
      name: "check",
      execute(context) {
        const nest: INest = prepare(context, { input: 1 }).value!;
        const levels: INest[] = [nest];
        while (levels.at(-1)!.inner !== undefined) levels.push(levels.at(-1)!.inner!);
        const { data } = levels.at(-1)!;
        const asked: Map<object, number> = new Map();
        kept.get = function (item) {
          asked.set(item, (asked.get(item) ?? 0) + 1);
          return get.call(this, item);
        };
        const ask = (value: INest, step: number): number[] => {
          asked.clear();
          assert.equal(consume(context, { input: { nest: value, step } }).value, step);
          return [...levels.slice(1), data!].map((item) => asked.get(item) ?? 0);
        };
        const once: number[] = ask(nest, 1);
        assert.equal(once.length, DEPTH + 1);
        assert.deepEqual(once, once.map(() => 1));
        assert.deepEqual(ask(nest, 2), once.map(() => 0));
        // A part of it is known by its bytes too. Only the copy that the record keeps goes through it.
        assert.deepEqual(ask(levels[1]!, 3), [2, ...once.slice(1).map(() => 1)]);
        assert.equal(partDigests.size, DEPTH + 1);

        // An equal answer that nobody knows gives the same name, and another number gives another.
        const names = [1, 1, 2].map((fill, i) => {
          const own: INest = levels.slice(1).reduce<INest>((inner) => ({ inner }), { data: new Float64Array(200).fill(fill) });
          consume(context, { input: { nest: i === 0 ? nest : own, step: 4 } });
          return [...db.store.records.values()].filter(({ query }) => query.name === "consume").at(-1)!.version;
        });
        assert.equal(names[0], names[1]);
        assert.notEqual(names[1], names[2]);
        return { success: true, value: null };
      },
    });
    assert.ok(read(db, (context) => check(context, { input: null })).success);
  } finally {
    kept.get = get;
    db.close();
  }
  assert.equal(partDigests.size, 0);
});

for (const capacity of [Infinity, 0])
  test(`retained inputs share nested digests until release at capacity ${capacity}`, (): void => {
    const db = createDatabase({ capacity });
    try {
      const leaf = (seed: number): Float64Array =>
        Float64Array.from({ length: 200 }, (_, i) => seed + i * 0.5);
      const prepare = db.register<number, IPrepared, never>({
        name: "prepare",
        execute: (_context, { input }) => ({
          success: true,
          value: { shared: { data: leaf(input) }, own: leaf(input + 1000) },
        }),
      });
      const share = db.register<IPrepared, IPrepared, never>({
        name: "share",
        execute: (_context, { input }) => ({
          success: true,
          value: { shared: input.shared, own: leaf(2000) },
        }),
      });
      const consume = db.register<{ readonly prepared: IPrepared; readonly step: number }, number, never>({
        name: "consume",
        execute: (_context, { input }) => ({
          success: true,
          value: input.prepared.shared.data[0]! + input.step,
        }),
      });

      // Only a query sees retained answers. The request boundary copies mutable arrays.
      const check = db.register<number, number, never>({
        name: "check",
        execute: (context, { input }) => {
          const first = prepare(context, { input });
          assert.ok(first.success);
          const a = first.value;
          const kept = db.store.kept.get(a);
          assert.ok(kept);
          assert.equal(kept.digest, null);
          assert.equal(kept.parts, undefined);
          assert.equal(db.store.partDigests.size, 0);

          const key = { prepared: a, step: 1 };
          const r1 = consume(context, { input: key });
          const r2 = consume(context, { input: { prepared: a, step: 2 } });
          assert.ok(r1.success && r1.value === 2);
          assert.ok(r2.success && r2.value === 3);
          assert.deepEqual(Object.getOwnPropertySymbols(db.store.kept), []);
          assert.equal(db.store.partDigests.size, 3);
          assert.equal(db.store.partDigests.get(a.shared)?.references, 1);
          assert.equal(db.store.partDigests.get(a.shared.data)?.references, 1);
          assert.equal(db.store.partDigests.get(a.own)?.references, 1);

          // An empty lookup still uses the canonical compact encoding for nested parts.
          const record = [...db.store.records.values()].find((r) => r.query.name === "consume");
          const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(key, undefined, new Map());
          assert.equal(record?.version, `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)}`);

          const second = share(context, { input: a });
          assert.ok(second.success);
          const b = second.value;
          assert.equal(b.shared, a.shared);
          const r3 = consume(context, { input: { prepared: b, step: 3 } });
          assert.ok(r3.success && r3.value === 4);
          assert.equal(db.store.partDigests.size, 4);
          assert.equal(db.store.partDigests.get(a.shared)?.references, 2);
          assert.equal(db.store.partDigests.get(a.shared.data)?.references, 2);
          assert.equal(db.store.partDigests.get(b.own)?.references, 1);
          return r3;
        },
      });
      const answer = read(db, (context) => check(context, { input: 1 }));
      assert.ok(answer.success && answer.value === 4);
      if (capacity === 0) {
        assert.equal(db.store.bytes, 0);
        assert.equal(db.store.charges.size, 0);
        assert.equal(db.store.kept.size, 0);
        assert.equal(db.store.partDigests.size, 0);
      } else {
        assert.equal(db.store.kept.size, 2);
        assert.equal(db.store.partDigests.size, 4);
      }
    } finally {
      db.close();
    }
    assert.equal(db.store.kept.size, 0);
    assert.equal(db.store.partDigests.size, 0);
  });

test("Prove ownership and release of shared empty input lists", (): void => {
  for (const count of [256, 512]) {
    const db = createDatabase();
    try {
      const echo = db.register<
        { readonly id: number; readonly empty: readonly unknown[]; readonly nested: readonly (readonly unknown[])[] },
        { readonly id: number; readonly len: number; readonly innerLen: number },
        never
      >({
        name: "echo-empty",
        execute: (_ctx, { input }) => ({
          success: true,
          value: {
            id: input.id,
            len: input.empty.length,
            innerLen: input.nested[0]?.length ?? -1,
          },
        }),
      });
      const sources: unknown[][] = [];
      const retainedRefs = new Set<unknown>();
      for (let i = 0; i < count; ++i) {
        const empty: unknown[] = [];
        const inner: unknown[] = [];
        sources.push(empty);
        const res = read(db, (ctx) => echo(ctx, { input: { id: i, empty, nested: [inner] } }));
        assert.ok(res.success && res.value.len === 0 && res.value.innerLen === 0);
      }
      // All N / 2N unfrozen empty arrays collapse to ONE shared frozen empty array,
      // and EMPTY_ARRAY is never retained inside `record.inputObjects`.
      for (const rec of db.store.records.values()) {
        if (rec.query.name !== "echo-empty") continue;
        const keyInput = rec.key.input as { readonly empty: readonly unknown[]; readonly nested: readonly (readonly unknown[])[] };
        retainedRefs.add(keyInput.empty);
        retainedRefs.add(keyInput.nested[0]!);
        assert.ok(Object.isFrozen(keyInput.empty));
        assert.equal(rec.inputObjects?.has(keyInput.empty), false);
      }
      assert.equal(retainedRefs.size, 1);

      // Later source mutation never corrupts retained keys or warm query answers.
      for (const s of sources) s.push(999);
      const warm = read(db, (ctx) => echo(ctx, { input: { id: 0, empty: [], nested: [[]] } }));
      assert.ok(warm.success && warm.value.len === 0 && warm.value.innerLen === 0);

      // Pre-frozen standard empty array keeps identity; exotic frozen empty array normalizes to shared EMPTY_ARRAY.
      const preFrozen = Object.freeze([] as unknown[]);
      const exoticFrozen = Object.freeze(Object.assign([] as unknown[], { tag: 1 }));
      const rPre = read(db, (ctx) => echo(ctx, { input: { id: 10_000, empty: preFrozen, nested: [[]] } }));
      const rExo = read(db, (ctx) => echo(ctx, { input: { id: 10_001, empty: exoticFrozen, nested: [[]] } }));
      assert.ok(rPre.success && rExo.success);
      const recPre = [...db.store.records.values()].find(
        (r) => (r.key.input as { id?: number }).id === 10_000,
      )!;
      const recExo = [...db.store.records.values()].find(
        (r) => (r.key.input as { id?: number }).id === 10_001,
      )!;
      assert.equal((recPre.key.input as { empty: unknown }).empty, preFrozen);
      assert.notEqual((recExo.key.input as { empty: unknown }).empty, exoticFrozen);
      assert.equal((recExo.key.input as { empty: unknown }).empty, [...retainedRefs][0]);
      assert.ok(db.memory().retained > 0);
    } finally {
      db.close();
    }
    assert.equal(db.memory().retained, 0);
    assert.equal(db.store.records.size, 0);
  }

  // Capacity 0 evicts retained records cleanly while preserving identical answers.
  const zeroCap = createDatabase({ capacity: 0 });
  try {
    const echo = zeroCap.register<readonly unknown[], number, never>({
      name: "echo-zero",
      execute: (_ctx, { input }) => ({ success: true, value: input.length }),
    });
    const src: unknown[] = [];
    const res = read(zeroCap, (ctx) => echo(ctx, { input: src }));
    src.push(1);
    assert.ok(res.success && res.value === 0);
    assert.equal(zeroCap.memory().retained, 0);
    assert.equal(zeroCap.store.records.size, 0);
  } finally {
    zeroCap.close();
  }
});

test("Retain exact input and field ownership through equal and refused replacements", (): void => {
  for (const n of [4, 8]) {
    let executions: number = 0;
    let oneExecs: number = 0;
    const db = createDatabase({
      observe: (event) => {
        if (event.type === "execute" && event.name === "read-target") ++executions;
        if (event.type === "execute" && event.name === "read-one") ++oneExecs;
      },
    });
    try {
      const makeModel = (id: string, name: string): IAutoMovieModelDeclaration => ({
        ...box(),
        id,
        name,
      });
      const leafChild = db.register<string, string, never>({
        name: "child-name",
        execute: (ctx, { input }) => {
          const m = ctx.member("model", input);
          const name = m?.field("name")?.value;
          return { success: true, value: name ?? "missing" };
        },
      });
      const readTarget = db.register<string, string, never>({
        name: "read-target",
        execute: (ctx, { input }) => {
          const all = ctx.index("model").map((m) => m.id).join(",");
          const c = leafChild(ctx, { input });
          return { success: true, value: `${c.value}|${all}` };
        },
      });
      const readOne = db.register<string, string, never>({
        name: "read-one",
        execute: (ctx, { input }) => leafChild(ctx, { input }),
      });

      const modelCol: string = collectionKey("model");
      const initial = Array.from({ length: n }, (_, i) => makeModel(`m-${i}`, `name-${i}`));
      assert.ok(db.submit("", initial).success);
      const beforeField = db.snapshot("")!.collections.get(modelCol)!.members.get("m-0")!.fields.get("name");
      assert.ok(beforeField !== undefined);

      // Equal replacement retains exact IField object identity and zero re-executions.
      const r1 = read(db, (ctx) => readOne(ctx, { input: "m-0" }));
      assert.ok(r1.success && r1.value === "name-0");
      assert.equal(oneExecs, 1);
      assert.ok(db.submit("", structuredClone(initial)).success);
      const afterEqualField = db.snapshot("")!.collections.get(modelCol)!.members.get("m-0")!.fields.get("name");
      assert.equal(afterEqualField, beforeField);

      // Unrelated sibling update preserves m-0's IField identity and causes zero re-executions of readOne("m-0").
      oneExecs = 0;
      const pin = db.pin("");
      const updatedSibling = initial.map((m, i) => (i === n - 1 ? makeModel(m.id, "sibling-edited") : m));
      assert.ok(db.submit("", updatedSibling).success);
      assert.equal(
        db.snapshot("")!.collections.get(modelCol)!.members.get("m-0")!.fields.get("name"),
        beforeField,
      );
      const r1After = read(db, (ctx) => readOne(ctx, { input: "m-0" }));
      assert.ok(r1After.success && r1After.value === "name-0");
      assert.equal(oneExecs, 0);

      // Inserted member invalidates index reader (`readTarget`).
      executions = 0;
      const t1 = read(db, (ctx) => readTarget(ctx, { input: "m-0" }));
      assert.ok(t1.success);
      assert.equal(executions, 1);
      assert.ok(db.submit("", [...updatedSibling, makeModel("m-extra", "extra")]).success);
      const t2 = read(db, (ctx) => readTarget(ctx, { input: "m-0" }));
      assert.ok(t2.success);
      assert.equal(executions, 2);
      assert.ok(t2.value.includes("m-extra"));

      // Changed child serial invalidates parent.
      assert.ok(db.submit("", { update: [makeModel("m-0", "updated-0")] }).success);
      const t3 = read(db, (ctx) => readTarget(ctx, { input: "m-0" }));
      assert.ok(t3.success);
      assert.equal(executions, 3);
      assert.ok(t3.value.startsWith("updated-0|"));

      // Inline shadowed root overrides entry without mutating entry or pin.
      const boundShadow = db.bind("", [makeModel("m-0", "shadowed-0")]);
      const shadowed = boundShadow({}, (ctx) => readOne(ctx, { input: "m-0" }));
      assert.ok(shadowed.success && shadowed.value === "shadowed-0");
      const pinnedVal = db.bind(pin, [])({}, (ctx) => readOne(ctx, { input: "m-0" }));
      assert.ok(pinnedVal.success && pinnedVal.value === "name-0");

      // Refused replacement (symbol in m-0) keeps last accepted root, attaches admission finding, and leaves pin intact!
      const refused = db.submit("", {
        update: [Object.assign(makeModel("m-0", "bad-0"), { bad: Symbol("nope") })],
      });
      assert.ok(!refused.success);
      assert.ok(refused.errors.some((e) => e.kind === "unsupported"));
      const afterRefused = db.bind("", [])<string, never, string | null>({}, (ctx) => readOne(ctx, { input: "m-0" }));
      assert.ok(!afterRefused.success);
      assert.equal(afterRefused.value, "updated-0");
      assert.ok(afterRefused.errors.some((e) => e.kind === "unsupported"));
      const pinStillClean = db.bind(pin, [])({}, (ctx) => readOne(ctx, { input: "m-0" }));
      assert.ok(pinStillClean.success && pinStillClean.value === "name-0");
      pin.release();
    } finally {
      db.close();
    }
  }
});
