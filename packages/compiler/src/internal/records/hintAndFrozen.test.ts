import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { box } from "../test/box";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { releaseRecord } from "./releaseRecord";

describe("Record hint separation, O(1) kept keying and frozen projections", (): void => {
  test.each([8, 16])("one new answer does not rescan %i distinct input rows", (count) => {
    const open = () => {
      const db = createDatabase();
      const rows = new Set<object>();
      let probes = 0;
      let candidates = 0;
      const has = db.store.kept.has.bind(db.store.kept);
      const keys = db.store.kept.keys.bind(db.store.kept);
      db.store.kept.keys = () => {
        candidates += db.store.kept.size;
        return keys();
      };
      db.store.kept.has = (item) => {
        if (rows.has(item)) ++probes;
        return has(item);
      };
      const evaluate = db.register<readonly { offset: number }[], { name: string | null; end: number }, never>({
        name: "endOfTrack",
        execute(context, { input }) {
          for (const row of input) rows.add(row);
          const name = context.member("sequence", "s")!.field("name")!.value;
          return { success: true, value: { name, end: input.at(-1)!.offset } };
        },
      });
      const bind = db.bind("", []);
      return {
        ask(name: string, input: readonly { offset: number }[]) {
          assert.ok(db.submit("", [sequence("s", name)]).success);
          probes = 0;
          candidates = 0;
          const result = bind.trace(() => read(db, (context) => evaluate(context, { input })));
          return { result, probes, candidates };
        },
        close: () => db.close(),
      };
    };
    const session = open();
    try {
      const rows = Array.from({ length: count }, (_, offset) => ({ offset }));
      const checks = [
        ["A", count], ["B", count], ["B", count + 1], ["A", count],
      ] as const;
      const costs: number[] = [];
      const inspected: number[] = [];
      for (const [name, end] of checks) {
        rows.at(-1)!.offset = end;
        const fresh = open();
        try {
          const current = session.ask(name, rows);
          const reference = fresh.ask(name, rows);
          assert.deepEqual(current.result, reference.result);
          assert.deepEqual(current.result.value.value, { name, end });
          assert.ok(current.result.dependency.complete);
          costs.push(reference.probes, current.probes);
          inspected.push(reference.candidates, current.candidates);
        } finally {
          fresh.close();
        }
      }
      assert.deepEqual(costs, checks.flatMap(() => [0, 0]));
      assert.deepEqual(inspected, [0, 0, 0, 0, 0, 0, 0, 2]);
    } finally {
      session.close();
    }
  });

  test("a nested or returned input row still shares its charge with the answer", () => {
    const db = createDatabase();
    try {
      type Row = { readonly offset: number };
      const echo = db.register<Row, Row, never>({
        name: "row", execute: (_, { input }) => ({ success: true, value: input }),
      });
      for (const mode of ["returned", "child", "both"] as const) {
        const rows = Array.from({ length: 8 }, (_, i) => Object.freeze({ offset: i + mode.length }));
        const query = db.register<readonly Row[], Row | number, never>({
          name: mode,
          execute(context, { input }) {
            const last = input.at(-1)!;
            if (mode !== "returned") echo(context, { input: last });
            return { success: true, value: mode === "child" ? last.offset : mode === "both" ? input[0]! : last };
          },
        });
        assert.ok(read(db, (context) => query(context, { input: rows })).success);
        const record = [...db.store.records.values()].find(({ query }) => query.name === mode)!;
        assert.ok(record.owners.input.has(rows.at(-1)!));
        assert.equal(record.inputObjects!.has(rows.at(-1)!), false);
        assert.equal(record.owners.input.has(rows[0]!), mode === "both");
      }
    } finally {
      db.close();
    }
  });

  test("key excludes optimization hints from cache identity, passes live hints on miss, and forbids declaration reads", (): void => {
    const db = createDatabase();
    const seenHints: (string | null)[] = [];
    const compute = db.register<
      { readonly x: number; readonly hint: string | null },
      { readonly result: number },
      never
    >({
      name: "hinted",
      key: ({ x }) => ({ x, hint: null }),
      execute(_context, { input }) {
        seenHints.push(input.hint);
        return { success: true, value: { result: input.x * 10 } };
      },
    });
    const impureProjected = db.register<{ readonly id: string; readonly hint: string }, string, never>({
      name: "impureProjected",
      key: ({ id }) => id,
      execute(context, { input }) {
        return {
          success: true,
          value: context.member("sequence", input.id)?.field("name")?.value ?? "",
        };
      },
    });
    try {
      const first = read(db, (context) => compute(context, { input: { x: 2, hint: "warm-a" } }));
      const second = read(db, (context) => compute(context, { input: { x: 2, hint: "warm-b" } }));
      assert.ok(first.success && second.success);
      assert.deepEqual(first.value, { result: 20 });
      assert.deepEqual(second.value, { result: 20 });
      // Same canonical key hits cache despite different hints; miss received live hint.
      assert.deepEqual(seenHints, ["warm-a"]);

      // Stored record key retains canonical null hint, never the ephemeral hint object.
      const record = [...db.store.records.values()].find((one) => one.query.name === "hinted");
      assert.ok(record !== undefined);
      assert.deepEqual(record.key.input, { x: 2, hint: null });

      // Projected keys are forbidden on non-invariant queries that read declarations.
      assert.ok(db.submit("", [sequence("s", "alpha")]).success);
      assert.throws(
        () => read(db, (context) => impureProjected(context, { input: { id: "s", hint: "h" } })),
        /projected key/,
      );
    } finally {
      db.close();
    }
  });

  test("frozen plain queries return zero-copy frozen views and still isolate answers containing TypedArrays", (): void => {
    const db = createDatabase();
    const frozenPure = db.register<number, { readonly nested: readonly number[] }, never>({
      name: "frozen.pure",
      frozen: true,
      execute: (_context, { input }) => ({ success: true, value: { nested: [input, input + 1] } }),
    });
    const frozenWithTypedArray = db.register<number, {
      readonly data: Float64Array;
      readonly again: readonly Float64Array[];
      readonly names: { readonly list: readonly string[] };
    }, never>({
      name: "frozen.typed",
      frozen: true,
      execute: (_context, { input }) => {
        const data: Float64Array = Float64Array.of(input, input + 1);
        return { success: true, value: { data, again: [data], names: { list: ["a", "b"] } } };
      },
    });
    const mutableQuery = db.register<number, { value: number }, never>({
      name: "mutable.out",
      execute: (_context, { input }) => ({ success: true, value: { value: input } }),
    });
    try {
      const a = read(db, (context) => frozenPure(context, { input: 3 }));
      const b = read(db, (context) => frozenPure(context, { input: 3 }));
      assert.ok(a.success && b.success);
      assert.equal(a.value, b.value);
      assert.ok(Object.isFrozen(a.value));
      assert.ok(Object.isFrozen(a.value.nested));

      // Answers containing TypedArrays are not deeply immutable, so caller mutation stays isolated.
      const t1 = read(db, (context) => frozenWithTypedArray(context, { input: 4 }));
      assert.ok(t1.success);
      t1.value.data[0] = 999;
      const t2 = read(db, (context) => frozenWithTypedArray(context, { input: 4 }));
      assert.ok(t2.success);
      assert.equal(t2.value.data[0], 4);
      // Only the array and what leads to it are copied, and an array at two places stays one.
      assert.equal(t2.value.again[0], t2.value.data);
      assert.notEqual(t2.value.data, t1.value.data);
      assert.equal(t2.value.names, t1.value.names);
      assert.ok(Object.isFrozen(t2.value.names.list));

      const m1 = read(db, (context) => mutableQuery(context, { input: 5 }));
      assert.ok(m1.success);
      m1.value.value = 999;
      const m2 = read(db, (context) => mutableQuery(context, { input: 5 }));
      assert.ok(m2.success);
      assert.equal(m2.value.value, 5);
    } finally {
      db.close();
    }
  });

  test("a long buffer that two versions share leaves the store only as a copy, whoever asks first", (): void => {
    const db = createDatabase();
    interface IValue {
      readonly edit: number;
      readonly deep: { readonly rows: readonly { readonly data: Float64Array }[] };
      readonly names: readonly string[];
    }
    const make = db.register<number, IValue, never>({
      name: "frozen.long",
      frozen: true,
      identity: () => "unit",
      execute: (_context, { input }) => ({
        success: true,
        value: {
          edit: input,
          deep: { rows: [{ data: Float64Array.from({ length: 1024 }, (_, i) => i) }] },
          names: ["a"],
        },
      }),
    });
    const ask = (input: number): IValue => {
      const answer = read(db, (context) => make(context, { input }));
      assert.ok(answer.success);
      return answer.value;
    };
    try {
      ask(0);
      const asked = [ask(1), ask(0), ask(1)];
      const charged = [...db.store.charges].filter(([owner]) => owner instanceof ArrayBuffer);
      assert.deepEqual(charged.map(([, charge]) => charge), [{ bytes: 8192, references: 2 }]);
      // Each record and list that leads to the buffer is copied with it, and nothing else is.
      assert.notEqual(asked[0]!.deep, asked[2]!.deep);
      assert.notEqual(asked[0]!.deep.rows[0], asked[2]!.deep.rows[0]);
      assert.equal(asked[0]!.names, asked[2]!.names);
      for (const { deep } of asked) {
        assert.ok(!db.store.charges.has(deep.rows[0]!.data.buffer));
        deep.rows[0]!.data.fill(-1);
      }
      for (const edit of [0, 1]) assert.ok(ask(edit).deep.rows[0]!.data.every((value, i) => value === i));
    } finally {
      db.close();
    }
  });

  test("shareable opaque invariant queries share across sessions via IAutoMovieCompilerSharedStore", (): void => {
    const shared = createSharedStore();
    let builds: number = 0;
    const open = () => {
      const db = createDatabase({ shared });
      const build = db.register<string, { readonly read: () => string }, never>({
        name: "opaque.shared",
        opaque: true,
        shareable: true,
        execute: (_context, { input }) => {
          ++builds;
          return { success: true, value: { read: () => `built:${input}` } };
        },
      });
      return { db, build };
    };
    const first = open();
    const second = open();
    try {
      const a = read(first.db, (context) => first.build(context, { input: "tree" }));
      const b = read(second.db, (context) => second.build(context, { input: "tree" }));
      assert.ok(a.success && b.success);
      assert.equal(a.value, b.value);
      assert.equal(b.value.read(), "built:tree");
      assert.equal(builds, 1);
    } finally {
      first.db.close();
      second.db.close();
      shared.close();
    }
  });

  test("kept answers carry monotonic handle ids and cached O(1) version strings matching equal unkept inputs", (): void => {
    const db = createDatabase();
    let consumeCalls: number = 0;
    const makeSmall = db.register<number, { readonly n: number }, never>({
      name: "small",
      execute: (_context, { input }) => ({ success: true, value: { n: input } }),
    });
    const consume = db.register<{ readonly n: number }, number, never>({
      name: "consume",
      execute: (_context, { input }) => {
        ++consumeCalls;
        return { success: true, value: input.n + 1 };
      },
    });
    const outer = db.register<
      number,
      {
        readonly id1: number;
        readonly id2: number;
        readonly v1: string;
        readonly v2: string;
        readonly matched: boolean;
      },
      never
    >({
      name: "outer",
      execute(context, { input }) {
        const s1 = makeSmall(context, { input }).value!;
        const s2 = makeSmall(context, { input: input + 1 }).value!;
        const k1 = db.store.kept.get(s1)!;
        const k2 = db.store.kept.get(s2)!;
        const c1 = consume(context, { input: s1 }).value!;
        const c2 = consume(context, { input: { n: input } }).value!;
        return {
          success: true,
          value: {
            id1: k1.id,
            id2: k2.id,
            v1: k1.version,
            v2: k2.version,
            matched: c1 === c2,
          },
        };
      },
    });
    try {
      const res = read(db, (context) => outer(context, { input: 7 }));
      assert.ok(res.success);
      assert.ok(res.value.id2 > res.value.id1);
      assert.ok(res.value.v1.startsWith("content:sha256:"));
      assert.notEqual(res.value.v1, res.value.v2);
      assert.equal(res.value.matched, true);
      assert.equal(consumeCalls, 1);
    } finally {
      db.close();
    }
  });

  test("projectMember returns zero-copy frozen plain fields and isolates fields containing typed arrays", (): void => {
    const db = createDatabase();
    const rigWithTypedArray: IAutoMovieRig = {
      type: "rig",
      id: "corded",
      links: [{ id: "root", mass: null, solids: [] }],
      loose: [{
        type: "cord",
        id: "rope",
        closed: false,
        rest: Float64Array.of(0, 0, 0, 1, 0, 0),
        radius: 0.01,
        density: 0.1,
        stretch: null,
        bend: 0,
        twist: 0,
        material: "rope",
        fixed: [{ link: "root", points: Uint32Array.of(0) }],
      }],
    };
    try {
      assert.ok(db.submit("", [box(2), sequence("s", "ok"), rigWithTypedArray]).success);
      const check = read(db, (context) => {
        const partsField = context.member("model", "box")!.field("parts")!;
        const firstParts = partsField.value;
        const secondParts = partsField.value;
        const looseField = context.member("rig", "corded")!.field("loose")!;
        const looseA = looseField.value!;
        const looseB = looseField.value!;
        return {
          samePartsRef: firstParts === secondParts,
          frozenParts: Object.isFrozen(firstParts),
          isolatedLooseRef: looseA !== looseB,
        };
      });
      assert.equal(check.samePartsRef, true);
      assert.equal(check.frozenParts, true);
      assert.equal(check.isolatedLooseRef, true);
    } finally {
      db.close();
    }
  });

  test("ownInput copies frozen getters/hidden keys and keepAnswer does not double-count identity outputs", (): void => {
    const db = createDatabase();
    let external: number = 10;
    const readGetter = db.register<{ readonly n: number }, number, never>({
      name: "frozen.getter",
      execute: (context, { input }) => {
        const tag = context.member("sequence", "s")?.field("name")?.value ?? "";
        return { success: true, value: input.n + (tag as string).length };
      },
    });
    const echo = db.register<readonly number[], readonly number[], never>({
      name: "identity.array",
      execute: (_context, { input }) => ({ success: true, value: input }),
    });
    const outer = db.register<readonly number[], string, never>({
      name: "outer.delegating",
      execute: (context, { input }) => {
        const inner = echo(context, { input });
        return { success: true, value: inner.success ? `len:${inner.value.length}` : "err" };
      },
    });
    try {
      assert.ok(db.submit("", [sequence("s", "a")]).success);
      const getterObj = Object.freeze({
        get n(): number {
          return external;
        },
      });
      const first = read(db, (context) => readGetter(context, { input: getterObj }));
      assert.ok(first.success);
      assert.equal(first.value, 11);
      // Mutate backing external state and trigger revalidation via declaration edit;
      // stored key must hold the snapshotted data property 10, not re-invoke the getter.
      external = 999;
      assert.ok(db.submit("", [sequence("s", "ab")]).success);
      const second = read(db, (context) => readGetter(context, { input: { n: 10 } }));
      assert.ok(second.success);
      assert.equal(second.value, 12);

      // Query returning its own input must not double-count elements between input and kept answer.
      const echoed = read(db, (context) => echo(context, { input: [1, 2] }));
      assert.ok(echoed.success);
      const record = [...db.store.records.values()].find((one) => one.query.name === "identity.array");
      assert.ok(record !== undefined);
      assert.equal(record.owners.input.get(record.key), 8);

      // Outer query whose child identity query marks a reused frozen input array as `kept`
      // must also remeasure its input and avoid double-counting the shared elements.
      const frozenInput = Object.freeze([3, 4]);
      const delegated = read(db, (context) => outer(context, { input: frozenInput }));
      assert.ok(delegated.success);
      assert.equal(delegated.value, "len:2");
      const outerRecord = [...db.store.records.values()].find(
        (one) => one.query.name === "outer.delegating",
      );
      assert.ok(outerRecord !== undefined);
      assert.equal(outerRecord.owners.input.get(outerRecord.key), 8);

      // Revalidation path (`testRecord -> runRecord` without `asked`): an outer query that
      // did not call `echo` on run 1 must still remeasure its retained input when revalidation
      // calls `echo` on the same frozen array and marks it `kept`.
      const revalOuter = db.register<readonly number[], string, never>({
        name: "outer.reval",
        execute: (context, { input }) => {
          const name = context.member("sequence", "s")?.field("name")?.value as string;
          if (name === "ab") return { success: true, value: "skipped" };
          const inner = echo(context, { input });
          return { success: true, value: inner.success ? `reval:${inner.value.length}` : "err" };
        },
      });
      const revalFrozen = Object.freeze([5, 6]);
      const r1 = read(db, (context) => revalOuter(context, { input: revalFrozen }));
      assert.ok(r1.success && r1.value === "skipped");
      const revalRecord = [...db.store.records.values()].find(
        (one) => one.query.name === "outer.reval",
      );
      assert.ok(revalRecord !== undefined);
      assert.equal(revalRecord.owners.input.get(revalRecord.key), 24);
      assert.ok(db.submit("", [sequence("s", "abc")]).success);
      const r2 = read(db, (context) => revalOuter(context, { input: revalFrozen }));
      assert.ok(r2.success && r2.value === "reval:2");
      assert.equal(revalRecord.owners.input.get(revalRecord.key), 8);

      // Held-parent path (`testRecord` returns `"held"` without re-executing parent):
      // when a child re-runs, marks the shared frozen input as `kept`, and backdates
      // an equal answer so the parent stays held, the parent must still refresh its
      // retained input charge from 24 -> 8 without re-executing.
      let heldParentRuns: number = 0;
      const heldChild = db.register<readonly number[], number, never>({
        name: "child.backdated",
        execute: (context, { input }) => {
          const name = context.member("sequence", "s")?.field("name")?.value as string;
          if (name === "abcd") echo(context, { input });
          return { success: true, value: input.length };
        },
      });
      const heldParent = db.register<readonly number[], number, never>({
        name: "parent.held",
        execute: (context, { input }) => {
          ++heldParentRuns;
          const res = heldChild(context, { input });
          return { success: true, value: res.success ? res.value : -1 };
        },
      });
      const heldFrozen = Object.freeze([7, 8]);
      const h1 = read(db, (context) => heldParent(context, { input: heldFrozen }));
      assert.ok(h1.success && h1.value === 2);
      assert.equal(heldParentRuns, 1);
      const heldParentRecord = [...db.store.records.values()].find(
        (one) => one.query.name === "parent.held",
      );
      assert.ok(heldParentRecord !== undefined);
      assert.equal(heldParentRecord.owners.input.get(heldParentRecord.key), 24);
      assert.ok(db.submit("", [sequence("s", "abcd")]).success);
      const h2 = read(db, (context) => heldParent(context, { input: heldFrozen }));
      assert.ok(h2.success && h2.value === 2);
      assert.equal(heldParentRuns, 1);
      assert.equal(heldParentRecord.owners.input.get(heldParentRecord.key), 8);
    } finally {
      db.close();
    }
  });

  test("raw ArrayBuffer answers charge full payload bytes without owner collision and release cleanly", (): void => {
    const db = createDatabase();
    const makeBuffer = db.register<number, ArrayBuffer, never>({
      name: "raw.buffer",
      execute: (_context, { input }) => ({ success: true, value: new ArrayBuffer(input) }),
    });
    try {
      const size: number = 65536;
      const out = read(db, (context) => makeBuffer(context, { input: size }));
      assert.ok(out.success);
      assert.equal(out.value.byteLength, size);
      const record = [...db.store.records.values()].find((one) => one.query.name === "raw.buffer");
      assert.ok(record !== undefined);
      assert.ok(db.store.bytes >= size);
      assert.equal(record.owners.answer.get(record.answer!.value as object), size);
      // Evicting the record must release both payload and metadata charges cleanly back to 0.
      releaseRecord(db.store, record);
      assert.equal(db.store.bytes, 0);
    } finally {
      db.close();
    }
  });

  test("reuses frozen siblings by ===, performs zero double refreshInputCharge scans on held hits, refuses unstable getters, and isolates projected-query full buffers", (): void => {
    const db = createDatabase();
    const shared = createSharedStore();
    const db2 = createDatabase({ shared });
    const dbShared = createDatabase({ shared });
    try {
      // 1. Deep-frozen sibling survives by `===` when mutable ancestor is copied; kept.version encodes once.
      const frozenSibling = Object.freeze({ tag: "keep-me", list: Object.freeze([1, 2]) });
      const unstableWrapper = { frozen: frozenSibling, mutable: [10] };
      const passObj = db.register<typeof unstableWrapper, number, never>({
        name: "reuse.sibling",
        execute: (_context, { input }) => ({ success: true, value: input.mutable[0]! }),
      });
      const out = read(db, (context) => passObj(context, { input: unstableWrapper }));
      assert.ok(out.success && out.value === 10);
      const rec = [...db.store.records.values()].find((one) => one.query.name === "reuse.sibling")!;
      const storedInput = rec.key.input as typeof unstableWrapper;
      assert.notEqual(storedInput, unstableWrapper);
      assert.equal(storedInput.frozen, frozenSibling);

      // 2. Held reuse looks through the input only after the store kept something new,
      // and never once inputObjects is empty.
      let keptHasCalls: number = 0;
      const origHas = db.store.kept.has.bind(db.store.kept);
      const origKeys = db.store.kept.keys.bind(db.store.kept);
      db.store.kept.keys = () => {
        keptHasCalls += db.store.kept.size;
        return origKeys();
      };
      db.store.kept.has = (obj: object): boolean => {
        if (obj === storedInput) ++keptHasCalls;
        return origHas(obj);
      };
      try {
        keptHasCalls = 0;
        const hit = read(db, (context) => passObj(context, { input: unstableWrapper }));
        assert.ok(hit.success && hit.value === 10);
        // Nothing was kept since the input was looked through, so it is not looked through again.
        assert.equal(keptHasCalls, 0);

        // Any newly kept object may be a part of it, so that asks for one look, and no second one.
        const other = db.register<string, { readonly made: string }, never>({
          name: "other.object",
          execute: (_context, { input }) => ({ success: true, value: { made: input } }),
        });
        assert.ok(read(db, (context) => other(context, { input: "new" })).success);
        for (const looks of [1, 0]) {
          keptHasCalls = 0;
          assert.ok(read(db, (context) => passObj(context, { input: unstableWrapper })).success);
          assert.equal(keptHasCalls, looks);
        }

        // Once inputObjects is empty, held reuse performs 0 scans.
        rec.inputObjects = new Set();
        keptHasCalls = 0;
        const hitEmpty = read(db, (context) => passObj(context, { input: unstableWrapper }));
        assert.ok(hitEmpty.success && hitEmpty.value === 10);
        assert.equal(keptHasCalls, 0);
      } finally {
        db.store.kept.has = origHas;
        db.store.kept.keys = origKeys;
      }

      // 3. Unstable frozen getter returning 1 then 2 is explicitly refused before caching.
      let ticks: number = 0;
      const unstableGetter = Object.freeze({
        get n(): number {
          return ++ticks;
        },
      });
      const readN = db.register<{ readonly n: number }, number, never>({
        name: "unstable.getter",
        execute: (_context, { input }) => ({ success: true, value: input.n * 10 }),
      });
      assert.throws(
        () => read(db, (context) => readN(context, { input: unstableGetter })),
        /Unstable getter/,
      );
      // Subsequent clean plain `{ n: 1 }` runs cleanly and matches cold.
      const clean1 = read(db, (context) => readN(context, { input: { n: 1 } }));
      assert.ok(clean1.success && clean1.value === 10);

      // 4. Frozen array accessor, symbol key, non-enumerable key, null-prototype, own __proto__ are copied safely.
      const exoticObj = Object.create(null) as Record<string, unknown>;
      exoticObj.a = 1;
      Object.defineProperty(exoticObj, "hidden", { value: 99, enumerable: false });
      Object.defineProperty(exoticObj, "__proto__", { value: { safe: true }, enumerable: true });
      Object.freeze(exoticObj);
      const readExotic = db.register<Record<string, unknown>, number, never>({
        name: "exotic.input",
        execute: (_context, { input }) => ({ success: true, value: (input.a as number) }),
      });
      assert.ok(read(db, (context) => readExotic(context, { input: exoticObj })).success);
      const exoticRec = [...db.store.records.values()].find((one) => one.query.name === "exotic.input")!;
      assert.notEqual(exoticRec.key.input, exoticObj);
      assert.equal("hidden" in (exoticRec.key.input as Record<string, unknown>), false);

      // 5. Key-projected query echoing a caller-owned full Uint8Array must copy it so caller
      // mutations cannot corrupt local or cross-session shared cached answers.
      const registerEchoBuf = (target: typeof db) =>
        target.register<Uint8Array, Uint8Array, never>({
          name: "projected.echoBuf",
          key: (buf) => buf.byteLength,
          execute: (_context, { input }) => ({ success: true, value: input }),
        });
      const echoA = registerEchoBuf(dbShared);
      const echoB = registerEchoBuf(db2);
      const callerBuf = new Uint8Array([1, 2, 3]);
      const projOut = read(dbShared, (context) => echoA(context, { input: callerBuf }));
      assert.ok(projOut.success);
      callerBuf[0] = 99;
      projOut.value[1] = 88;
      const fromLocal = read(dbShared, (context) => echoA(context, { input: new Uint8Array([7, 7, 7]) }));
      const fromOtherSession = read(db2, (context) => echoB(context, { input: new Uint8Array([9, 9, 9]) }));
      assert.ok(fromLocal.success && fromOtherSession.success);
      assert.deepEqual([...fromLocal.value], [1, 2, 3]);
      assert.deepEqual([...fromOtherSession.value], [1, 2, 3]);

      // 6. `kept.version` caches after first access and does 0 further digest computations.
      const makeVal = db.register<number, { readonly k: number }, never>({
        name: "kept.verOnce",
        execute: (_context, { input }) => ({ success: true, value: { k: input } }),
      });
      const kvOut = read(db, (context) => makeVal(context, { input: 11 }));
      assert.ok(kvOut.success);
      const keptEntry = db.store.kept.get(
        [...db.store.records.values()].find((r) => r.query.name === "kept.verOnce")!.answer!.value as object,
      )!;
      const digestGetter = Object.getOwnPropertyDescriptor(keptEntry, "digest")!.get!;
      let digestCalls: number = 0;
      Object.defineProperty(keptEntry, "digest", {
        configurable: true,
        get() {
          ++digestCalls;
          return digestGetter.call(this);
        },
      });
      const v1 = keptEntry.version;
      const v2 = keptEntry.version;
      assert.equal(v1, v2);
      assert.equal(digestCalls, 1);
    } finally {
      db.close();
      dbShared.close();
      db2.close();
      shared.close();
    }
  });
});
