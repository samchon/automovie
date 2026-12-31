import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDatabase } from "../internal/records/createDatabase";
import { box } from "../internal/test/box";
import { read } from "../internal/test/read";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";

describe("Records of a session", (): void => {
  const sum = (runs: number[]): IAutoMovieCompilerRecords.IDefinition<{ readonly a: number; readonly b: number }, number, "range"> => ({
    name: "test.sum",
    compute: (_context, input) => {
      runs.push(input.a);
      return { success: true, value: input.a + input.b };
    },
  });

  test("a registered computation keeps its definition across hits and misses", () => {
    const db = createDatabase();
    try {
      const runs: number[] = [];
      const definition = { ...sum(runs) };
      const add = AutoMovieCompilerRecording.create({ registry: db }).record(definition);
      const ask = (a: number) => read(db, (context) => add(context, { a, b: 1 }));
      assert.equal(ask(1).value, 2);
      definition.compute = () => ({ success: true, value: -1 });
      assert.equal(ask(1).value, 2);
      assert.equal(ask(2).value, 3);
      assert.deepEqual(runs, [1, 2]);
    } finally {
      db.close();
    }
  });

  test("an equal input is answered without a second run", (): void => {
    const db = createDatabase();
    const runs: number[] = [];
    const add = AutoMovieCompilerRecording.create({ registry: db }).record(sum(runs));
    for (const input of [{ a: 1, b: 2 }, { b: 2, a: 1 }]) assert.equal(read(db, (context) => add(context, input)).value, 3);
    assert.equal(runs.length, 1);
    assert.equal(read(db, (context) => add(context, { a: 2, b: 2 })).value, 4);
    assert.equal(runs.length, 2);
    db.close();
  });

  test("versions of one identity are each answered right", (): void => {
    const db = createDatabase();
    const last = AutoMovieCompilerRecording.create({ registry: db }).record<{ readonly id: string; readonly v: number }, number, never>({
      name: "test.last", identity: (input) => input.id, compute: (_context, input) => ({ success: true, value: input.v }),
    });
    assert.deepEqual([1, 2, 1].map((v) => read(db, (context) => last(context, { id: "x", v })).value), [1, 2, 1]);
    db.close();
  });

  test("a record that promises settled answers keeps what it built, and any other one a copy", (): void => {
    for (const settled of [false, true]) {
      const db = createDatabase();
      const made = { points: [1, 2, 3] };
      const { record } = AutoMovieCompilerRecording.create({ registry: db });
      const inner = record<number, typeof made, never>({
        name: "test.made", settled, key: (input) => input, compute: () => ({ success: true, value: made }),
      });
      const same = record<null, boolean, never>({
        name: "test.same",
        compute: (context) => ({ success: true, value: inner(context, 1).value === made }),
      });
      assert.equal(read(db, (context) => same(context, null)).value, settled);
      // Whoever asks from outside may write into what it gets.
      const lent = read(db, (context) => inner(context, 1)).value!;
      lent.points[0] = 9;
      assert.deepEqual([made.points, read(db, (context) => inner(context, 1)).value], [[1, 2, 3], made]);
      db.close();
    }
  });

  test("a name used twice is a fault of the program", (): void => {
    const db = createDatabase();
    const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
    records.record(sum([]));
    assert.throws(() => records.record(sum([])));
    db.close();
  });

  /** The declared width of the box, or nothing when no box is declared. */
  const width = (context: IAutoMovieCompilerQueryContext): number | undefined => {
    const value = context.member("model", "box")?.child("parts")?.child(0)?.child("shape")?.child("width")?.value;
    return typeof value === "number" ? value : undefined;
  };

  /** Answers the width of the box, and counts its runs. */
  const measure = (runs: number[]): IAutoMovieCompilerRecords.IDefinition<null, number | "absent", never> => ({
    name: "test.measure",
    compute: (context) => {
      const value: number | undefined = width(context);
      runs.push(value ?? 0);
      return { success: true, value: value ?? "absent" };
    },
  });

  test("an edit of something that was not read runs nothing", (): void => {
    const db = createDatabase();
    const runs: number[] = [];
    const ask = AutoMovieCompilerRecording.create({ registry: db }).record(measure(runs));
    assert.ok(db.submit("", [box(1)]).success);
    assert.equal(read(db, (context) => ask(context, null)).value, 1);
    assert.ok(db.submit("", { update: [{ ...box(1), name: "Another name" }] }).success);
    assert.equal(read(db, (context) => ask(context, null)).value, 1);
    assert.deepEqual(runs, [1]);
    db.close();
  });

  test("an edit of something that was read is seen, also when it is taken back", (): void => {
    const db = createDatabase();
    const runs: number[] = [];
    const ask = AutoMovieCompilerRecording.create({ registry: db }).record(measure(runs));
    for (const value of [1, 2, 1]) {
      assert.ok(db.submit("", [box(value)]).success);
      assert.equal(read(db, (context) => ask(context, null)).value, value);
    }
    assert.deepEqual(runs, [1, 2, 1]);
    db.close();
  });

  test("an equal answer switches dependencies and restores them across edits and eviction", () => {
    function session(capacity?: number) {
      const db = createDatabase({ capacity });
      const records = AutoMovieCompilerRecording.create({ registry: db });
      const runs: string[] = [];
      const select = records.record<null, number, never>({
        name: "test.select",
        compute(context) {
          const id = width(context) === 1 ? "left" : "right";
          runs.push(id);
          const value = context.member("model", id)?.child("parts")?.child(0)?.child("shape")?.child("width")?.value;
          assert.ok(typeof value === "number");
          return { success: true, value };
        },
      });
      return {
        runs,
        close: () => db.close(),
        answer(selector: number, left: number, right: number) {
          assert.ok(db.submit("", [box(selector), { ...box(left), id: "left" }, { ...box(right), id: "right" }]).success);
          return read(db, (context) => select(context, null));
        },
      };
    }
    const cached = session();
    const evicted = session(0);
    try {
      for (const [selector, left, right, expected] of [
        [1, 3, 3, 3], [2, 3, 3, 3], [2, 5, 3, 3], [2, 5, 7, 7],
        [1, 5, 7, 5], [1, 5, 3, 5], [1, 3, 3, 3],
      ] as const) {
        const fresh = session();
        try {
          const answer = fresh.answer(selector, left, right);
          assert.ok(answer.success && answer.value === expected);
          assert.deepEqual(cached.answer(selector, left, right), answer);
          assert.deepEqual(evicted.answer(selector, left, right), answer);
          assert.deepEqual(fresh.runs, [selector === 1 ? "left" : "right"]);
        } finally {
          fresh.close();
        }
      }
      assert.deepEqual(cached.runs, ["left", "right", "right", "left", "left"]);
      assert.deepEqual(evicted.runs, ["left", "right", "right", "right", "left", "left", "left"]);
    } finally {
      cached.close();
      evicted.close();
    }
  });

  test("an equal new answer leaves its readers alone and a changed one reaches them", (): void => {
    const db = createDatabase();
    const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
    const runs: string[] = [];
    const wide = records.record<null, boolean, never>({
      name: "test.wide",
      compute: (context) => {
        runs.push("wide");
        return { success: true, value: (width(context) ?? 0) > 0.5 };
      },
    });
    const reader = records.record<null, string, never>({
      name: "test.reader",
      compute: (context) => {
        runs.push("reader");
        return { success: true, value: wide(context, null).value ? "wide" : "narrow" };
      },
    });
    const steps: readonly { readonly width: number; readonly answer: string; readonly runs: readonly string[] }[] = [
      { width: 1, answer: "wide", runs: ["reader", "wide"] },
      { width: 2, answer: "wide", runs: ["wide"] },
      { width: 0.25, answer: "narrow", runs: ["wide", "reader"] },
    ];
    for (const step of steps) {
      runs.length = 0;
      assert.ok(db.submit("", [box(step.width)]).success);
      assert.equal(read(db, (context) => reader(context, null)).value, step.answer);
      assert.deepEqual(runs, step.runs);
    }
    db.close();
  });

  test("a declaration that was missing is found when it is added", (): void => {
    const db = createDatabase();
    const ask = AutoMovieCompilerRecording.create({ registry: db }).record(measure([]));
    assert.equal(read(db, (context) => ask(context, null)).value, "absent");
    assert.ok(db.submit("", { add: [box(3)] }).success);
    assert.equal(read(db, (context) => ask(context, null)).value, 3);
    db.close();
  });

  test("a refusal is kept with its errors and its warnings", (): void => {
    const db = createDatabase();
    const finding = (severity: "error" | "warning"): IAutoMovieCompilerRegistry.IRelative<"range"> => ({
      domain: "compiler", producer: "test.refuse", kind: "range", severity, path: "", segments: [],
      sources: [], iterations: [], value: 7, expected: "At most 5", reason: `An ${severity} of 2.`, fix: "State less.",
    });
    let runs: number = 0;
    const refuse = AutoMovieCompilerRecording.create({ registry: db }).record<number, number, "range">({
      name: "test.refuse",
      compute: () => {
        ++runs;
        return { success: false, value: null, errors: [finding("error")], warnings: [finding("warning")] };
      },
    });
    for (let i: number = 0; i < 2; ++i)
      assert.deepEqual(read(db, (context) => refuse(context, 7)), {
        success: false, value: null, errors: [finding("error")], warnings: [finding("warning")],
      });
    assert.equal(runs, 1);
    db.close();
  });

  test("a failure keeps the value that it brings, and an equal one leaves its readers alone", (): void => {
    const db = createDatabase();
    const records: IAutoMovieCompilerRecords = AutoMovieCompilerRecording.create({ registry: db });
    const runs: string[] = [];
    // A width above 5 is cut to 5 and told.
    const cut = records.record<null, { readonly width: number }, "range", { readonly width: number }>({
      name: "test.cut",
      compute: (context) => {
        runs.push("cut");
        const value: number = width(context) ?? 0;
        if (value <= 5) return { success: true, value: { width: value } };
        return { success: false, value: { width: 5 }, errors: [{
          domain: "compiler", producer: "test.cut", kind: "range", severity: "error", path: "", segments: [],
          sources: [], iterations: [], value: null, expected: "At most 5", reason: "It is too wide.", fix: "State less.",
        }] };
      },
    });
    const twice = records.record<null, number, never>({
      name: "test.twice",
      compute: (context) => {
        runs.push("twice");
        return { success: true, value: 2 * cut(context, null).value.width };
      },
    });
    for (const [stated, doubled, ran, whole] of [
      [4, 8, ["twice", "cut"], true],
      [7, 10, ["cut", "twice"], false],
      // Cut to the same width with the same words, so the reader stands.
      [9, 10, ["cut"], false],
      // The same value, and now it is all that was asked.
      [5, 10, ["cut", "twice"], true],
    ] as const) {
      runs.length = 0;
      assert.ok(db.submit("", [box(stated)]).success);
      assert.equal(read(db, (context) => twice(context, null)).value, doubled);
      assert.deepEqual(runs, ran);
      assert.equal(read(db, (context) => cut(context, null)).success, whole);
    }
    db.close();
  });

  test("an opaque answer stays the same object", (): void => {
    const db = createDatabase();
    let runs: number = 0;
    const line = AutoMovieCompilerRecording.create({ registry: db }).record<number, { readonly at: (second: number) => number }, never>({
      name: "test.line", opaque: true,
      compute: (_context, slope) => {
        ++runs;
        return { success: true, value: { at: (second) => slope * second } };
      },
    });
    const first = read(db, (context) => line(context, 3)).value;
    assert.ok(first);
    assert.equal(first.at(2), 6);
    assert.equal(read(db, (context) => line(context, 3)).value, first);
    assert.equal(runs, 1);
    db.close();
  });

  test("the context of a finished request is refused before anything runs", (): void => {
    const db = createDatabase();
    const runs: number[] = [];
    const add = AutoMovieCompilerRecording.create({ registry: db }).record(sum(runs));
    const finished: IAutoMovieCompilerQueryContext = read(db, (context) => context);
    assert.throws(() => add(finished, { a: 1, b: 2 }));
    assert.deepEqual(runs, []);
    db.close();
  });

  test("a tree, a chain and a single link are three inputs of one computation", (): void => {
    interface ILink {
      readonly parent: number | null;
      readonly mass: number;
    }
    const subjects: readonly { readonly links: readonly ILink[]; readonly total: number }[] = [
      { links: [{ parent: null, mass: 10 }, { parent: 0, mass: 4 }, { parent: 0, mass: 2.5 }], total: 16.5 },
      // The masses 1 to 40 add up to 40 · 41 / 2.
      { links: Array.from({ length: 40 }, (_, i) => ({ parent: i === 0 ? null : i - 1, mass: i + 1 })), total: 820 },
      { links: [{ parent: null, mass: 7 }], total: 7 },
    ];
    const db = createDatabase();
    let runs: number = 0;
    const weigh = AutoMovieCompilerRecording.create({ registry: db }).record<readonly ILink[], number, never>({
      name: "test.weigh",
      compute: (_context, links) => {
        ++runs;
        return { success: true, value: links.reduce((total, link) => total + link.mass, 0) };
      },
    });
    for (let round: number = 0; round < 2; ++round) {
      for (const subject of subjects) assert.equal(read(db, (context) => weigh(context, subject.links)).value, subject.total);
      assert.equal(runs, 3);
    }
    db.close();
  });

  test("edited and zero-capacity sessions match a fresh session across edits and evictions", (): void => {
    const editedRuns: number[] = [];
    const evictedRuns: number[] = [];
    const edited = createDatabase();
    const evicted = createDatabase({ capacity: 0 });
    const askEdited = AutoMovieCompilerRecording.create({ registry: edited }).record(measure(editedRuns));
    const askEvicted = AutoMovieCompilerRecording.create({ registry: evicted }).record(measure(evictedRuns));
    try {
      const sequence = [
        [box(1)],
        [box(2)],
        [{ ...box(2), name: "Renamed" }],
        [box(1)],
        [],
      ] as const;
      for (const nodes of sequence) {
        assert.ok(edited.submit("", nodes).success);
        assert.ok(evicted.submit("", nodes).success);
        const fresh = createDatabase();
        const askFresh = AutoMovieCompilerRecording.create({ registry: fresh }).record(measure([]));
        assert.ok(fresh.submit("", nodes).success);

        const expected = read(fresh, (context) => askFresh(context, null));
        assert.deepEqual(read(edited, (context) => askEdited(context, null)), expected);
        assert.deepEqual(read(evicted, (context) => askEvicted(context, null)), expected);
        // Second read on capacity: 0 recomputes cleanly after eviction and still matches.
        assert.deepEqual(read(evicted, (context) => askEvicted(context, null)), expected);
        fresh.close();
      }
      // `capacity: 0` recomputed every read (2 reads per step = 10), while `edited` skipped the unread name edit!
      assert.equal(evictedRuns.length, 10);
      assert.ok(editedRuns.length < evictedRuns.length);
    } finally {
      edited.close();
      evicted.close();
    }
  });
});
