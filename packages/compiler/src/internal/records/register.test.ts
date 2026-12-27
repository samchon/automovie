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
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";

function widthOf(context: IAutoMovieCompilerQueryContext): number {
  const shape = context.member("model", "box")?.child("parts")?.child(0)?.child("shape")?.value;
  return shape?.type === "box" && typeof shape.width === "number" ? shape.width : 0;
}

function numberOf(context: IAutoMovieCompilerQueryContext, id: string): number {
  return Number(context.member("sequence", id)?.field("name")?.value ?? "0");
}

describe("Inline declarations", (): void => {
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
