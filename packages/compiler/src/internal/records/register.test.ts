import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { box } from "../test/box";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import type { IDatabase } from "./IDatabase";
import type { IRequest } from "./IRequest";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { refuseRing } from "./refuseRing";

function widthOf(context: IAutoMovieCompilerQueryContext): number {
  const shape = context.member("model", "box")?.child("parts")?.child(0)?.child("shape")?.value;
  return shape?.type === "box" && typeof shape.width === "number" ? shape.width : 0;
}

function numberOf(context: IAutoMovieCompilerQueryContext, id: string): number {
  return Number(context.member("sequence", id)?.field("name")?.value ?? "0");
}

describe("Inline declarations", (): void => {
  test.each([8, 16])("one verification of a shared chain for %i branches and repeated calls", (n) => {
    const db = createDatabase();
    try {
      assert.ok(db.submit("", [sequence("x", "3")]).success);
      const chain: ReturnType<typeof query<number>> = query(db, "chain", (context, input) =>
        input === "0" ? numberOf(context, "x") : 1 + chain(context, String(Number(input) - 1)));
      const branch = query(db, "branch", (context, input) => chain(context, String(n - 1)) + Number(input));
      const ask = (ctx: IAutoMovieCompilerQueryContext) =>
        Array.from({ length: n }, (_, i) => branch(ctx, String(i)));
      const expected = read(db, ask);
      assert.deepEqual(expected, Array.from({ length: n }, (_, i) => n + 2 + i));
      let visits = 0;
      for (const record of db.store.records.values())
        record.edges = new Proxy(record.edges, {
          get(target, key, receiver) {
            if (key === "0") ++visits;
            return Reflect.get(target, key, receiver);
          },
        });
      const answer = db.bind("", [])({ local: box(2) }, (context) => {
        const values = ask(context);
        for (let i = 0; i < n; ++i) assert.equal(branch(context, "0"), expected[0]);
        return { success: true, value: values };
      });
      assert.deepEqual(answer.value, expected);
      assert.ok(visits > 0 && visits <= 2 * n, String(visits));
    } finally {
      db.close();
    }
  });

  test.each([8, 16])("an equal borrowed child stops the edit before %i parents", (n) => {
    const db = createDatabase();
    try {
      let children = 0;
      let parents = 0;
      const child = query(db, "numeric", (context) => {
        ++children;
        return numberOf(context, "x");
      });
      const parent = query(db, "shift", (context, id) => {
        ++parents;
        return widthOf(context) + child(context, "") + Number(id);
      });
      const run = db.bind("", []);
      const ask = (width: number, x: number) => {
        const answer = run({ local: box(width) }, (ctx) => ({
          success: true, value: Array.from({ length: n }, (_, i) => parent(ctx, String(i))),
        }));
        assert.ok(answer.success);
        assert.deepEqual(answer.value, Array.from({ length: n }, (_, i) => width + x + i));
      };
      assert.ok(db.submit("", [sequence("x", "1")]).success);
      assert.equal(read(db, (ctx) => child(ctx, "")), 1);
      ask(2, 1);
      assert.ok(db.submit("", [sequence("x", "01")]).success);
      ask(2, 1);
      const equal = [children, parents];
      assert.ok(db.submit("", [sequence("x", "2")]).success);
      ask(2, 2);
      ask(3, 2);
      assert.deepEqual([equal, parents], [[2, n], 3 * n]);
    } finally {
      db.close();
    }
  });

  test.each([8, 16])("a hidden branch stays idle under %i borrowers", (n) => {
    const db = createDatabase();
    try {
      const seen: number[] = [];
      const child: ReturnType<typeof query<number>> = query(db, "visible", (ctx, id) => {
        if (id !== "0") return child(ctx, String(Number(id) - 1));
        const x = numberOf(ctx, "x");
        seen.push(x);
        return x;
      });
      const parent = query(db, "offset", (ctx) => child(ctx, String(n)) + numberOf(ctx, "x"));
      const run = db.bind("", []);
      const ask = (value: string) => run({ local: sequence("x", value) }, (ctx) => ({
        success: true, value: parent(ctx, ""),
      }));
      assert.ok(db.submit("", [sequence("x", "1")]).success);
      assert.equal(read(db, (ctx) => child(ctx, String(n))), 1);
      assert.equal(ask("1").value, 2);
      assert.ok(db.submit("", [sequence("x", "100")]).success);
      assert.equal(ask("2").value, 4);
      assert.deepEqual(seen, [1, 2]);
      assert.equal(read(db, (ctx) => child(ctx, String(n))), 100);
    } finally {
      db.close();
    }
  });

  test.each([8, 16])("Reuse independent opaque preparations and fixed inner calls across unrelated roots (%i)", (n) => {
    const db = createDatabase();
    try {
      let built = 0;
      let entered = 0;
      let owned = 0;
      const prepare = (borrowable: boolean) => db.register<string, object, never>({
        name: borrowable ? "prepared" : "owned", opaque: true, borrowable,
        execute(context) {
          if (borrowable) ++built;
          else ++owned;
          return { success: true, value: { width: widthOf(context) } };
        },
      });
      const independent = prepare(true);
      const local = prepare(false);
      const run = db.bind("", []);
      const fixed = query(db, "fixed", () => {
        ++entered;
        const result = run({ local: sequence("offset", "7") }, (ctx) =>
          ({ success: true, value: numberOf(ctx, "offset") + widthOf(ctx) }));
        assert.ok(result.success);
        return result.value;
      });
      assert.ok(db.submit("", [box(2)]).success);
      const ask = (ctx: IAutoMovieCompilerQueryContext) => [
        fixed(ctx, ""), independent(ctx, { input: "" }).value, local(ctx, { input: "" }).value,
      ];
      const original = read(db, ask);
      for (let i = 0; i < n; ++i)
        assert.deepEqual(run({ local: sequence(String(i)) }, (ctx) => ({ success: true, value: ask(ctx) })).value, original);
      const clean = [built, entered, owned];
      const changed = run({ local: box(3) }, (ctx) => ({ success: true, value: ask(ctx) }));
      assert.deepEqual(changed.value, [10, { width: 3 }, { width: 3 }]);
      assert.deepEqual([clean, built, entered], [[1, 1, n + 1], 2, 2]);
    } finally {
      db.close();
    }
  });

  test("the next version of one runs only what reads the field that changed", (): void => {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    const width: ReturnType<typeof query<number>> = query(db, "width", (context) => {
      runs.push("width");
      return widthOf(context);
    });
    const name: ReturnType<typeof query<string | null>> = query(db, "name", (context) => {
      runs.push("name");
      return context.member("model", "box")?.field("name")?.value ?? null;
    });
    const run: IAutoMovieCompilerRequest["run"] = db.bind("", []);
    for (const value of [1, 2]) {
      const result = run({ local: box(value) }, (context) =>
        ({ success: true, value: [width(context, ""), name(context, "")] }));
      assert.deepEqual(result.value, [value, "Box"]);
    }
    assert.deepEqual(runs, ["width", "name", "width"]);
  });

  test("a computation that reads two versions of one finds both again after an edit elsewhere", (): void => {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    const width: ReturnType<typeof query<number>> = query(db, "width", (context) => {
      runs.push("width");
      return widthOf(context);
    });
    const binding: IBinding = db.bind("", []);
    function under(value: number): number {
      const result = binding({ local: box(value) }, (context) => ({ success: true, value: width(context, "") }));
      assert.ok(result.success);
      return result.value;
    }
    const outer: ReturnType<typeof query<number>> = query(db, "outer", () => {
      runs.push("outer");
      return under(1) + under(2);
    });
    assert.equal(read(db, (context) => outer(context, "")), 3);
    assert.deepEqual(runs.splice(0), ["outer", "width", "width"]);
    for (const id of ["a", "b"]) {
      assert.ok(db.submit("", { add: [sequence(id)] }).success);
      assert.equal(read(db, (context) => outer(context, "")), 3);
    }
    assert.deepEqual(runs, []);
  });

  test("one that a computation lays over its request keeps the computation when something else changes", (): void => {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    db.submit("", [sequence("size", "2"), sequence("other")]);
    const width: ReturnType<typeof query<number>> = query(db, "width", (context) => {
      runs.push("width");
      return widthOf(context);
    });
    const binding: IBinding = db.bind("", []);
    const outer: ReturnType<typeof query<number>> = query(db, "outer", (context) => {
      runs.push("outer");
      const result = binding({ local: box(numberOf(context, "size")) }, (inner) =>
        ({ success: true, value: width(inner, "") }));
      assert.ok(result.success);
      return result.value;
    });
    assert.equal(read(db, (context) => outer(context, "")), 2);
    db.submit("", { update: [sequence("other", "changed")] });
    assert.equal(read(db, (context) => outer(context, "")), 2);
    assert.deepEqual(runs.splice(0), ["outer", "width"]);
    db.submit("", { update: [sequence("size", "5")] });
    assert.equal(read(db, (context) => outer(context, "")), 5);
    assert.deepEqual(runs, ["outer", "width"]);
  });
});

describe("Versions of one identity", (): void => {
  test("two in one computation are both right and both found again", (): void => {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    db.submit("", [sequence("x", "1")]);
    const scaled = db.register<number, number, never>({
      name: "scaled", identity: () => "one",
      execute(context, { input }) {
        runs.push(`scaled ${input}`);
        return { success: true, value: input * numberOf(context, "x") };
      },
    });
    const sum: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
      runs.push("sum");
      let total: number = 0;
      for (const input of [3, 4, 4, 3, 4]) total += scaled(context, { input }).value!;
      return total;
    });
    assert.equal(read(db, (context) => sum(context, "")), 18);
    // Within one request an answer is shared.
    assert.deepEqual(runs.splice(0), ["sum", "scaled 3", "scaled 4"]);
    db.submit("", { add: [sequence("other")] });
    assert.equal(read(db, (context) => sum(context, "")), 18);
    assert.deepEqual(runs, []);
    db.submit("", { update: [sequence("x", "2")] });
    assert.equal(read(db, (context) => sum(context, "")), 36);
  });

  test("all that the last run asked for are found again when it runs anew, and no older one stays", (): void => {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    // It reads no declaration, so no edge names its answers.
    const square = db.register<number, number, never>({
      name: "square", identity: () => "one",
      execute(_context, { input }) {
        runs.push(`square ${input}`);
        return { success: true, value: input * input };
      },
    });
    const sum: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
      runs.push("sum");
      let total: number = numberOf(context, "x");
      for (const input of total % 2 === 0 ? [3, 4, 5] : [5, 4, 3]) total += square(context, { input }).value!;
      return total;
    });
    for (const x of [1, 2, 3]) {
      assert.ok(db.submit("", [sequence("x", String(x))]).success);
      assert.equal(read(db, (context) => sum(context, "")), 50 + x);
    }
    assert.deepEqual(runs.splice(0), ["sum", "square 5", "square 4", "square 3", "sum", "sum"]);

    const ask = (...inputs: readonly number[]): number => {
      for (const input of inputs)
        assert.equal(read(db, (context) => square(context, { input }).value), input * input);
      return db.store.records.size;
    };
    // Beside the sum stand the version that a request asks for and all that the one before it asked for.
    assert.equal(ask(6), 5);
    assert.deepEqual(runs.splice(0), ["square 6"]);
    assert.equal(ask(4), 3);
    assert.equal(ask(6, 4, 6), 3);
    assert.deepEqual(runs, []);
    assert.equal(ask(3), 3);
    assert.deepEqual(runs, ["square 3"]);
    db.close();
  });

  test("going back to the first input gives the first answer", (): void => {
    const db: IDatabase = createDatabase();
    const width: ReturnType<typeof query<number>> = query(db, "width", (context) => widthOf(context));
    for (const value of [1, 2, 1]) {
      db.submit("", [box(value)]);
      assert.equal(read(db, (context) => width(context, "")), value);
    }
  });
});

describe("A ring of computations", (): void => {
  test.each([8, 16])("Format the least cycle rotation without sorting every rotation (%i)", (n) => {
    const db = createDatabase();
    try {
      const request: IRequest = {
        store: db.store, number: 1, base: db.snapshot("")!, bases: new Set(), running: new Map(),
        aside: new Map(), units: new Set(), admitted: new Set(), loose: new Set(),
      };
      let peak = 0;
      for (const word of ["aaba", "0010", "ab", "🧊\ue000", "a", "aaabaaaa"]) {
        const symbols = [...word];
        const cycle = Array.from({ length: word === "a" ? 1 : n }, (_, i) => symbols[i % symbols.length]!);
        const turns = cycle.map((_, i) => [...cycle.slice(i), ...cycle.slice(0, i)]);
        const least = turns.reduce((best, next) => {
          const at = best.findIndex((name, i) => name !== next[i]);
          return at >= 0 && next[at]! < best[at]! ? next : best;
        });
        for (const turn of turns) {
          let reads = 0;
          const names = new Proxy(turn, { get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          } });
          assert.throws(() => refuseRing(request, names), (error) => error === request.refusal && error instanceof Error);
          assert.equal(request.refusal?.value, [...least, least[0]].join(" -> "));
          peak = Math.max(peak, reads);
        }
      }
      assert.ok(peak > 0 && peak <= 7 * n, String(peak));
    } finally {
      db.close();
    }
  });

  test("is named from its least name, wherever it was entered", (): void => {
    const db: IDatabase = createDatabase();
    const calls: Record<string, ReturnType<typeof query<number>>> = {};
    const next: Readonly<Record<string, string>> = { a: "b", b: "c", c: "a" };
    for (const name of ["c", "a", "b"])
      calls[name] = query(db, name, (context) => calls[next[name]!]!(context, "") + 1);
    const run: IAutoMovieCompilerRequest["run"] = db.bind("", []);
    for (const name of ["b", "c"]) {
      const result = run({}, (context) => ({ success: true, value: calls[name]!(context, "") }));
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => [error.kind, error.value]), [["cycle", "a -> b -> c -> a"]]);
        assert.equal(Object.getPrototypeOf(result.errors[0]!), Object.prototype);
        assert.equal(result.errors[0]!.severity, "error");
        assert.deepEqual(result.errors[0]!.segments, []);
        assert.ok(!("stack" in result.errors[0]!));
      assert.equal(db.store.records.size, 0);
    }
    // The session goes on.
    assert.equal(read(db, () => 1), 1);
  });

  test("that an edit makes is refused, and one that an edit takes away is not", (): void => {
    const db: IDatabase = createDatabase();
    const calls: Record<string, ReturnType<typeof query<number>>> = {};
    calls["a"] = query(db, "a", (context) => {
      const width: number = widthOf(context);
      return width > 1 ? calls["b"]!(context, "") : width;
    });
    calls["b"] = query(db, "b", (context) => calls["a"]!(context, "") + 1);
    const run: IAutoMovieCompilerRequest["run"] = db.bind("", []);
    for (const width of [1, 2, 1]) {
      db.submit("", [box(width)]);
      const result = run({}, (context) => ({ success: true, value: calls["b"]!(context, "") }));
      if (width === 1) assert.equal(result.value, 2);
      else {
        assert.ok(!result.success);
        assert.deepEqual(result.errors.map((error) => error.value), ["a -> b -> a"]);
      }
    }
  });
});

test("a runtime object that its computation calls equal keeps its place and leaves its readers alone", (): void => {
  const db: IDatabase = createDatabase();
  const runs: string[] = [];
  const reader = db.register<null, { readonly text: string; readonly read: () => string }, never>({
    name: "reader", opaque: true, equals: (before, after) => before.text === after.text,
    execute(context) {
      runs.push("reader");
      const text: string = widthOf(context) > 1 ? "wide" : "narrow";
      return { success: true, value: { text, read: () => text } };
    },
  });
  const outer: ReturnType<typeof query<string>> = query(db, "outer", (context) => {
    runs.push("outer");
    const { value } = reader(context, { input: null });
    return value!.read();
  });
  const ask = (width: number): string => {
    db.submit("", [box(width)]);
    return read(db, (context) => outer(context, ""));
  };
  assert.equal(ask(2), "wide");
  runs.length = 0;
  assert.equal(ask(3), "wide");
  assert.deepEqual(runs.splice(0), ["reader"]);
  assert.equal(ask(1), "narrow");
  assert.deepEqual(runs, ["reader", "outer"]);
});

test("a motion that goes on from another one reads its state at the join alone", (): void => {
  const db: IDatabase = createDatabase();
  const runs: string[] = [];
  const first: ReturnType<typeof query<readonly number[]>> = query(db, "first", (context) => {
    runs.push("first");
    return [0, 1, 2, 3].map((second) => numberOf(context, `at${second}`));
  });
  const join: ReturnType<typeof query<number>> = query(db, "join", (context, second) => {
    runs.push("join");
    return first(context, "")[Number(second)]!;
  });
  const second: ReturnType<typeof query<number>> = query(db, "second", (context) => {
    runs.push("second");
    return 10 * join(context, "1");
  });
  function change(...values: readonly number[]): number {
    db.submit("", values.map((value, i) => sequence(`at${i}`, String(value))));
    runs.length = 0;
    return read(db, (context) => second(context, ""));
  }
  assert.equal(change(1, 2, 3, 4), 20);
  assert.equal(change(1, 2, 3, 5), 20);
  assert.deepEqual(runs, ["first", "join"]);
  assert.equal(change(1, 6, 3, 5), 60);
  assert.deepEqual(runs, ["first", "join", "second"]);
});

test("dynamic durability switching, warning-only invalidation, execute throws, and reuse-observer throws leave zero orphans (Item 12)", (): void => {
  // 1. Dynamic edge switch: child switches from high-durability model to low-durability sequence
  // with equal answer -> old model edits do 0 work, new sequence edits invalidate parent.
  const runs: string[] = [];
  const db: IDatabase = createDatabase();
  try {
    assert.ok(db.submit("", [box(5), sequence("flag", "model"), sequence("val", "5")]).success);
    const dynamicChild = query(db, "dynChild", (context) => {
      runs.push("dynChild");
      const mode = context.member("sequence", "flag")?.field("name")?.value;
      return mode === "model" ? widthOf(context) : numberOf(context, "val");
    });
    const dynParent = query(db, "dynParent", (context) => {
      runs.push("dynParent");
      return dynamicChild(context, "") * 10;
    });
    assert.equal(read(db, (context) => dynParent(context, "")), 50);
    runs.length = 0;

    // Switch mode from model -> sequence while returning equal value 5 -> parent backdates.
    assert.ok(db.submit("", { update: [sequence("flag", "seq")] }).success);
    assert.equal(read(db, (context) => dynParent(context, "")), 50);
    assert.deepEqual(runs.splice(0), ["dynChild"]);

    // Old source (model) edit now does 0 work!
    assert.ok(db.submit("", { update: [box(99)] }).success);
    assert.equal(read(db, (context) => dynParent(context, "")), 50);
    assert.deepEqual(runs, []);

    // New source (sequence val) edit invalidates both child and parent.
    assert.ok(db.submit("", { update: [sequence("val", "7")] }).success);
    assert.equal(read(db, (context) => dynParent(context, "")), 70);
    assert.deepEqual(runs.splice(0), ["dynChild", "dynParent"]);

    // 2. Warning-only change with equal value invalidates downstream.
    const warnChild = db.register<string, number, "note">({
      name: "warn.only",
      execute: (context) => {
        const tag = context.member("sequence", "val")?.field("name")?.value as string;
        return {
          success: true,
          value: 42,
          warnings: [{
            domain: "compiler",
            severity: "warning",
            producer: "warn.only",
            kind: "note",
            path: "",
            segments: [],
            sources: [],
            iterations: [],
            value: tag,
            expected: "",
            reason: tag,
            fix: "",
          }],
        };
      },
    });
    let parentWarnRuns: number = 0;
    const warnParent = db.register<string, string, never>({
      name: "warn.parent",
      execute: (context) => {
        ++parentWarnRuns;
        const got = warnChild(context, { input: "" });
        return { success: true, value: got.warnings?.[0]?.reason ?? "" };
      },
    });
    assert.equal(read(db, (context) => warnParent(context, { input: "" })).value, "7");
    assert.equal(parentWarnRuns, 1);
    assert.ok(db.submit("", { update: [sequence("val", "8")] }).success);
    assert.equal(read(db, (context) => warnParent(context, { input: "" })).value, "8");
    assert.equal(parentWarnRuns, 2);

    // 3. Throw on first execute & on revalidation leaves no busy/orphan residue and retries cleanly.
    let shouldThrow: boolean = true;
    const flaky = db.register<string, number, never>({
      name: "flaky",
      execute: (context) => {
        const n = numberOf(context, "val");
        if (shouldThrow) throw new Error("boom");
        return { success: true, value: n };
      },
    });
    assert.throws(() => read(db, (context) => flaky(context, { input: "" })), /boom/);
    assert.equal([...db.store.records.values()].some((r) => r.query.name === "flaky"), false);
    shouldThrow = false;
    assert.equal(read(db, (context) => flaky(context, { input: "" })).value, 8);
    const flakyRec = [...db.store.records.values()].find((r) => r.query.name === "flaky")!;
    const serialBefore = flakyRec.serial;
    shouldThrow = true;
    assert.ok(db.submit("", { update: [sequence("val", "9")] }).success);
    assert.throws(() => read(db, (context) => flaky(context, { input: "" })), /boom/);
    assert.equal(flakyRec.busy, false);
    assert.equal(flakyRec.serial, serialBefore);
    shouldThrow = false;
    assert.equal(read(db, (context) => flaky(context, { input: "" })).value, 9);
  } finally {
    db.close();
  }

  // 4. Throwing reuse observer on a shared-store hit (even at capacity 0) leaves 0 zero-serial orphans.
  const shared = createSharedStore();
  const producer = createDatabase({ shared });
  let throwReuse: boolean = true;
  const consumer = createDatabase({
    capacity: 0,
    shared,
    observe(event) {
      if (event.type === "reuse" && throwReuse) throw new Error("reuse-abort");
    },
  });
  try {
    const pQ = producer.register<number, number, never>({
      name: "shared.orphanCheck",
      execute: (_context, { input }) => ({ success: true, value: input * 3 }),
    });
    const cQ = consumer.register<number, number, never>({
      name: "shared.orphanCheck",
      execute: (_context, { input }) => ({ success: true, value: input * 3 }),
    });
    assert.equal(read(producer, (context) => pQ(context, { input: 4 })).value, 12);
    assert.throws(() => read(consumer, (context) => cQ(context, { input: 4 })), /reuse-abort/);
    assert.equal(consumer.store.records.size, 0);
    assert.equal(consumer.store.bytes, 0);
    throwReuse = false;
    assert.equal(read(consumer, (context) => cQ(context, { input: 4 })).value, 12);
  } finally {
    producer.close();
    consumer.close();
    shared.close();
  }
});

interface ITrack {
  readonly source: string;
  readonly points: Float64Array;
}

function openTrack(opaque: boolean, capacity = Infinity) {
  const db = createDatabase({ capacity });
  const starts: (string | null)[] = [];
  let builds = 0;
  const track = db.register<{ id: string; edit: number }, ITrack, "missing">({
    name: "track",
    identity: ({ id }) => id,
    opaque,
    borrowable: opaque,
    frozen: !opaque,
    settled: true,
    execute(context, { input }, before) {
      starts.push(before?.source ?? null);
      const source = context.member("sequence", input.id)?.field("name")?.value;
      if (!source || source.startsWith("missing"))
        return {
          success: false, value: null,
          errors: [{
            domain: "compiler", severity: "error", producer: "track", kind: "missing",
            path: "", segments: [], sources: [], iterations: [], value: source ?? null,
            expected: "a track", reason: source ?? "absent", fix: "restore the track",
          }],
        };
      if (before?.source === source) return { success: true, value: before };
      ++builds;
      return { success: true, value: { source, points: new Float64Array([Number(source)]) } };
    },
  });
  return {
    db, starts, builds: () => builds,
    ask(source: string | null, edit: number, id = "s") {
      assert.ok(db.submit("", source === null ? [] : [sequence(id, source)]).success);
      return read(db, (context) => track(context, { input: { id, edit } }));
    },
  };
}

for (const opaque of [false, true])
  for (const changeKey of [false, true])
    test(`a corrected ${opaque ? "runtime" : "plain"} track can resume after failed ${changeKey ? "versions" : "revalidations"}`, () => {
      const session = openTrack(opaque);
      const { db, starts } = session;
      try {
        let edit = 0;
        let coldBuilds = 0;
        const ask = (source: string | null) => {
          const key = changeKey ? ++edit : 0;
          const result = session.ask(source, key);
          const fresh = openTrack(opaque);
          try {
            assert.deepEqual(result, fresh.ask(source, key));
            coldBuilds += fresh.builds();
            assert.deepEqual(session.ask(source, key), result);
          } finally {
            fresh.db.close();
          }
          return result;
        };
        assert.ok(ask("7").success);
        const first = [...db.store.records.values()][0]!;
        const { points } = first.answer!.value as ITrack;
        for (const source of [null, "missing A", "missing B"]) {
          const failed = ask(source);
          assert.ok(!failed.success);
          assert.equal(failed.value, null);
          assert.deepEqual(failed.errors.map(({ reason }) => reason), [source ?? "absent"]);
          assert.ok(db.store.charges.has(points.buffer));
        }
        assert.ok(ask("7").success);
        assert.equal(session.builds(), 1);
        assert.ok(coldBuilds > session.builds());
        const changed = ask("11");
        assert.ok(changed.success);
        assert.equal(changed.value.points[0], 11);
        assert.equal(session.builds(), 2);
        assert.deepEqual(starts, [null, "7", "7", "7", "7", "7"]);
        if (!changeKey) assert.equal(db.store.charges.has(points.buffer), false);
      } finally {
        db.close();
      }
      assert.equal(db.store.charges.size, 0);
    });

test("when only the current failure fits, it stays warm and correction rebuilds", () => {
  const source = "missing " + "x".repeat(1024);
  const control = openTrack(true);
  try {
    const expected = control.ask(source, 0);
    assert.ok(!expected.success);
    const capacity = control.db.store.bytes;
    const session = openTrack(true, capacity);
    try {
      assert.ok(session.ask("7", 0).success);
      assert.deepEqual(session.ask(source, 0), expected);
      assert.ok(session.db.store.bytes <= capacity);
      assert.deepEqual(session.ask(source, 0), expected);
      assert.deepEqual(session.starts, [null, "7"]);
      assert.ok(session.ask("7", 0).success);
      assert.equal(session.builds(), 2);
    } finally {
      session.db.close();
    }
  } finally {
    control.db.close();
  }
});

test("a failed edit can use a partial zero but cannot lend it to another identity", () => {
  const db = createDatabase();
  try {
    const starts: (number | null | undefined)[] = [];
    const partial = db.register<{ id: string; value: number | null }, number, "missing", number | null>({
      name: "partial",
      identity: ({ id }) => id,
      execute(_context, { input }, before) {
        starts.push(before);
        return {
          success: false, value: input.value,
          errors: [{
            domain: "compiler", severity: "error", producer: "partial", kind: "missing",
            path: "", segments: [], sources: [], iterations: [], value: input.id,
            expected: "a complete value", reason: "incomplete", fix: "complete the input",
          }],
        };
      },
    });
    const ask = (id: string, value: number | null) =>
      read(db, (context) => partial(context, { input: { id, value } }));
    assert.equal(ask("one", 0).value, 0);
    assert.equal(ask("one", null).value, null);
    assert.equal(ask("two", 5).value, 5);
    assert.equal(ask("one", 2).value, 2);
    assert.deepEqual(starts, [undefined, 0, undefined, 0]);
  } finally {
    db.close();
  }
});
