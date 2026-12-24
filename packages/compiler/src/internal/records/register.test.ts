import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionInterval,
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

interface ISample {
  readonly second: number;
  readonly value: number;
}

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
    const scaled = db.register<number, number, never, "content">({
      name: "scaled", keying: "content", identity: () => "one",
      execute(context, { input }) {
        runs.push(`scaled ${input}`);
        return { success: true, value: input * numberOf(context, "x") };
      },
    });
    const sum: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
      runs.push("sum");
      let total: number = 0;
      for (const input of [3, 4, 4, 3, 4]) total += scaled(context, { type: "content", input }).value!;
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
    const square = db.register<number, number, never, "content">({
      name: "square", keying: "content", identity: () => "one",
      execute(_context, { input }) {
        runs.push(`square ${input}`);
        return { success: true, value: input * input };
      },
    });
    const sum: ReturnType<typeof query<number>> = query(db, "sum", (context) => {
      runs.push("sum");
      let total: number = numberOf(context, "x");
      for (const input of total % 2 === 0 ? [3, 4, 5] : [5, 4, 3]) total += square(context, { type: "content", input }).value!;
      return total;
    });
    for (const x of [1, 2, 3]) {
      assert.ok(db.submit("", [sequence("x", String(x))]).success);
      assert.equal(read(db, (context) => sum(context, "")), 50 + x);
    }
    assert.deepEqual(runs.splice(0), ["sum", "square 5", "square 4", "square 3", "sum", "sum"]);

    // A request for another version alone leaves room for that one only.
    assert.equal(read(db, (context) => square(context, { type: "content", input: 6 }).value), 36);
    assert.equal(db.store.beside.size, 0);
    assert.equal(db.store.records.size, 2);
    assert.equal(read(db, (context) => square(context, { type: "content", input: 4 }).value), 16);
    assert.deepEqual(runs, ["square 6", "square 4"]);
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

describe("Seconds", (): void => {
  /** An answer of four values at 0, 1, 2 and 3 s, and a reader of some of them. */
  function open(seconds: IAutoMovieMotionInterval): {
    readonly change: (...values: readonly number[]) => void;
    readonly total: () => number;
    readonly runs: string[];
  } {
    const db: IDatabase = createDatabase();
    const runs: string[] = [];
    const samples = db.register<null, readonly ISample[], never, "content">({
      name: "samples", keying: "content",
      execute(context) {
        runs.push("samples");
        return { success: true, value: [0, 1, 2, 3].map((second) => ({ second, value: numberOf(context, `at${second}`) })) };
      },
      within: (answer, { start, end }) => answer.filter(({ second }) => start <= second && second <= end),
      differs: (before, after) => before.flatMap(({ second, value }, i) =>
        value === after[i]!.value ? [] : [{ start: second, end: second }]),
    });
    const total: ReturnType<typeof query<number>> = query(db, "total", (context) => {
      runs.push("total");
      const part = samples(context, { type: "content", input: null }, seconds);
      assert.ok(part.success);
      assert.ok(part.value.every(({ second }) => seconds.start <= second && second <= seconds.end));
      return part.value.reduce((sum, { value }) => sum + value, 0);
    });
    return {
      change: (...values): void => {
        assert.ok(db.submit("", values.map((value, i) => sequence(`at${i}`, String(value)))).success);
      },
      total: () => read(db, (context) => total(context, "")),
      runs,
    };
  }

  test("a reader of one second is left alone by another", (): void => {
    const { change, total, runs }: ReturnType<typeof open> = open({ start: 1, end: 1 });
    change(1, 2, 3, 4);
    assert.equal(total(), 2);
    assert.deepEqual(runs.splice(0), ["total", "samples"]);
    change(1, 2, 3, 5);
    assert.equal(total(), 2);
    assert.deepEqual(runs.splice(0), ["samples"]);
    change(1, 7, 3, 5);
    assert.equal(total(), 7);
    assert.deepEqual(runs.splice(0), ["samples", "total"]);
  });

  test("a change that begins where the reader ends reaches it", (): void => {
    const { change, total, runs }: ReturnType<typeof open> = open({ start: 1, end: 2 });
    change(1, 2, 3, 4);
    assert.equal(total(), 5);
    runs.length = 0;
    change(1, 2, 6, 4);
    assert.equal(total(), 8);
    assert.deepEqual(runs, ["samples", "total"]);
  });

  test("a computation that cannot give a part refuses to be asked for one", (): void => {
    const db: IDatabase = createDatabase();
    const whole = db.register<null, number, never, "content">({
      name: "whole", keying: "content", execute: () => ({ success: true, value: 1 }),
    });
    assert.throws(() => read(db, (context) =>
      whole(context, { type: "content", input: null }, { start: 0, end: 1 })), /No part/);
    assert.throws(() => db.register<null, number, never, "content">({
      name: "half", keying: "content", execute: () => ({ success: true, value: 1 }), within: (answer) => answer,
    }), /changes are told/);
  });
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
