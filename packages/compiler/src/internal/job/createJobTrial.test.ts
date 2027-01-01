import type { IAutoMovieSequence, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieCompiler,
  type IAutoMovieCompilerJobRequest,
  type IAutoMovieCompilerPin,
} from "../../index";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { cloneProjection } from "../records/cloneProjection";
import { copyAnswer } from "../records/copyAnswer";
import { createDatabase } from "../records/createDatabase";
import { createSharedStore } from "../records/createSharedStore";
import { inspectOpaque } from "../records/inspectOpaque";
import { measureValue } from "../records/measureValue";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { registerPasses } from "../staging-compilation/registerPasses";
import { box } from "../test/box";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";

const debits: readonly IAutoMovieCompilerJobRequest.Resource[] = [
  "occurrences", "boundaries", "dependencies", "drafts", "retimes",
  "renewals", "attempts", "operations", "traversed",
];

test("a provider installs once and charges each fresh binding to its own trial", () => {
  const first = AutoMovieCompiler.createJobTrial();
  let active = first;
  const session = createSession({ trial: () => active }, productionServices);
  try {
    const view = session.open("");
    const before = first.usage().spent.operations;
    const model = view.model;
    const bound = 1 + Reflect.ownKeys(model).length;
    assert.equal(first.usage().spent.operations - before, 1 + bound);
    const prior = first.usage();
    assert.equal(view.model, model);
    assert.deepEqual(first.usage(), prior);
    active = AutoMovieCompiler.createJobTrial();
    const other = session.open("").model;
    assert.equal(active.usage().spent.operations, bound);
    assert.deepEqual(first.usage(), prior);
    assert.deepEqual(other.product(box(), { type: "scene" }), model.product(box(), { type: "scene" }));
  } finally {
    session.database.close();
  }
});

test.each([8, 16])("plain admission charges %i numeric slots once through a repeated owner", (count) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const rows = Array.from({ length: count }, (_, i) => i);
    read(db, () => {
      const before = trial.usage().spent;
      const result = measureValue(db.store, { rows, alias: rows }, { snapshot: true });
      const after = trial.usage().spent;
      assert.deepEqual(result.value, { rows, alias: rows });
      assert.equal(after.operations - before.operations, 2 + count);
      assert.equal(after.traversed - before.traversed, 16 + 8 * count);
    });
  } finally {
    db.close();
  }
});

test("provider accounting stops at a throwing slot without rereading a length", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  const ordinary = createDatabase();
  try {
    function inspect(database: typeof db): PropertyKey[] {
      const reads: PropertyKey[] = [];
      const rows = new Proxy([4, 5, 6, 7], {
        get(target, key, receiver) {
          reads.push(key);
          if (key === "1") throw new Error("second row unavailable");
          return Reflect.get(target, key, receiver);
        },
      });
      const before = trial.usage().spent;
      assert.throws(() => measureValue(database.store, rows, { snapshot: true }), /second row unavailable/u);
      if (database === db) {
        const after = trial.usage().spent;
        assert.equal(after.operations - before.operations, 2);
        assert.equal(after.traversed - before.traversed, 16);
      }
      return reads;
    }
    const expected = inspect(ordinary);
    assert.deepEqual(expected.filter((key) => key !== "length"), ["0", "1"]);
    read(db, () => assert.deepEqual(inspect(db), expected));
    assert.equal(trial.usage().live, 0);
  } finally {
    db.close();
    ordinary.close();
  }
});

test("projected provider rows charge their visible slots without describing the declaration", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const rows = Object.freeze([1, 2, 3]);
    const projection = { first: rows, again: rows };
    Object.setPrototypeOf(projection, {
      get inherited(): never {
        return assert.fail("projection read an inherited slot");
      },
    });
    Object.freeze(projection);
    read(db, () => {
      const before = trial.usage().spent;
      const bytes = inspectOpaque(db.store, projection, () => assert.fail("no binary owner"),
        new Set(), new Set([projection]));
      const after = trial.usage().spent;
      assert.equal(bytes, 48);
      assert.equal(after.operations - before.operations, 5);
      assert.equal(after.traversed - before.traversed, 48);
    });
  } finally {
    db.close();
  }
});

test("observing a query leaves it shareable and expires with the running frame", () => {
  const shared = createSharedStore();
  const first = AutoMovieCompiler.createJobTrial();
  const next = AutoMovieCompiler.createJobTrial();
  let active = first;
  let executions = 0;
  let expired: (() => unknown) | undefined;
  function readLength(name: string) {
    const session = createSession({ shared, trial: () => active }, productionServices);
    try {
      const size = query(session.database, "measuredLength", (context, id) => {
        ++executions;
        const work = context.work;
        assert.ok(work);
        assert.equal(work(), active);
        expired = work;
        work()!.debit("attempts");
        return id.length;
      });
      const view = session.open("");
      assert.equal(view.work?.(), active);
      return view.run({}, (context) => ({ success: true, value: size(context, name) })).value;
    } finally {
      session.database.close();
    }
  }
  try {
    assert.equal(readLength("film"), 4);
    assert.ok(expired);
    assert.throws(expired, /Expired compiler context/u);
    const before = first.usage();
    assert.equal(before.spent.attempts, 1);
    active = next;
    assert.equal(readLength("film"), 4);
    assert.equal(executions, 1);
    assert.equal(next.usage().spent.attempts, 0);
    assert.equal(readLength("camera"), 6);
    assert.equal(executions, 2);
    assert.equal(next.usage().spent.attempts, 1);
    assert.deepEqual(first.usage(), before);
  } finally {
    shared.close();
  }
});

test.each([2, 4])("the Compiler charges %i Film entries and their distinct cuts only when laid out", (count) => {
  const input: IAutoMovieSequence = {
    type: "sequence", id: "colour", name: null, rate: { numerator: 24, denominator: 1 },
    entries: Array.from({ length: count }, (_, i) => ({
      type: "gap", id: String(i), frames: 24, filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
    })),
  };
  const first = AutoMovieCompiler.createJobTrial({ boundaries: count });
  let current = first;
  using session = new AutoMovieCompiler({ trial: () => current });
  using reference = new AutoMovieCompiler();
  const film = session.film;
  const production = film.prepare(input);
  if (!production.success) assert.fail(JSON.stringify(production.errors));
  const layout = reference.film.layout(input);
  assert.ok(layout.success);
  assert.deepEqual(film.layout(production.value), layout);
  assert.equal(first.usage().exceeded, "boundaries");
  assert.equal(first.usage().spent.boundaries, count + 1);
  assert.equal(first.usage().spent.occurrences, count);
  current = AutoMovieCompiler.createJobTrial({ occurrences: count });
  assert.equal(film.prepare(production.value).value, production.value);
  assert.deepEqual(film.layout(production.value), layout);
  assert.equal(current.usage().spent.occurrences, 0);
  assert.equal(current.usage().spent.boundaries, 0);
  assert.deepEqual(film.layout(input), layout);
  assert.equal(current.usage().spent.occurrences, count);
  assert.equal(current.usage().spent.boundaries, count + 1);
  assert.equal(current.usage().exceeded, null);
  assert.equal(first.usage().spent.occurrences, count);
});

test.each([2, 4])("checks %i unselected groups and their nested choices on one reading miss", (count) => {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "branch", bodies: [], end: atMoment("finish"),
    statements: [
      momentAt("start", 0), momentAt("finish", 5),
      {
        type: "choice", id: "outer", at: atMoment("start"),
        groups: [
          { id: "first", statements: [momentAt("taken", 1)] },
          ...Array.from({ length: count }, (_, i) => ({
            id: "group" + i, statements: [{
              type: "choice" as const, id: "inner", at: atMoment("start"),
              groups: [
                { id: "a", statements: [momentAt("one", 2)] },
                { id: "b", statements: [momentAt("two", 3)] },
              ],
            }],
          })),
        ],
      },
    ],
  };
  const expected = 4 + 3 * count;
  const trial = AutoMovieCompiler.createJobTrial({ occurrences: expected - 1 });
  const db = createDatabase({ trial: () => trial });
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }), () => db.store.activeTrial);
    const props = { staging, rigs: {} };
    const reference = AutoMovieKinematicsStagingReading.read(props);
    if (!reference.success) assert.fail(JSON.stringify(reference.errors));
    for (let i = 0; i < 2; ++i) {
      assert.deepEqual(read(db, (context) => register(context).readStaging(staging.id, props)), reference);
      assert.equal(trial.usage().spent.occurrences, expected);
      assert.equal(trial.usage().spent.attempts, 1 + 2 * count);
      assert.equal(trial.usage().exceeded, "occurrences");
    }
  } finally {
    db.close();
  }
});

test.each([2, 4])("the Compiler charges three nested repeats under each of %i passes only on a miss", (count) => {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "nested", bodies: [], end: atMoment("finish"),
    statements: [
      momentAt("start", 0), momentAt("finish", count * 3),
      {
        type: "cycle", id: "outer", from: atMoment("start"),
        until: { type: "passes", count }, period: { least: 3, most: 3 },
        members: [{ phase: 0, statements: [{
          type: "cycle", id: "inner", from: { type: "edge", statement: "outer", side: "begin" },
          until: { type: "passes", count: 3 }, period: { least: 1, most: 1 },
          members: [{ phase: 0, statements: [{
            type: "instant", id: "mark",
            bounds: [{ after: { type: "edge", statement: "inner", side: "begin" }, least: 0, most: 0 }],
          }] }],
        }] }],
      },
    ],
  };
  // Two clock anchors, the outer cycle, and one inner cycle plus three marks per pass.
  const expected = 3 + count * 4;
  const trial = AutoMovieCompiler.createJobTrial({ occurrences: expected - 1 });
  const later = AutoMovieCompiler.createJobTrial({ occurrences: 0 });
  let active = trial;
  const db = createDatabase({ trial: () => active });
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }), () => db.store.activeTrial);
    const props = { staging, rigs: {} };
    const baseline = AutoMovieKinematicsStagingReading.read(props);
    if (!baseline.success) assert.fail(JSON.stringify(baseline.errors));
    const ask = () => read(db, (context) => register(context).readStaging(staging.id, props));
    const result = read(db, () => {
      active = later;
      return ask();
    });
    assert.deepEqual(result, baseline);
    assert.equal(trial.usage().spent.occurrences, expected);
    assert.equal(trial.usage().exceeded, "occurrences");
    assert.deepEqual(ask(), baseline);
    assert.equal(later.usage().spent.occurrences, 0);
    assert.equal(later.usage().exceeded, null);
  } finally {
    db.close();
  }
});

test("the same choice reads changed motion, while a pin and undo keep the earlier decision", () => {
  const source = (angle: number): IAutoMovieStaging => {
    const base = createBarrierStaging({ angle, end: 5 });
    return {
      ...base,
      statements: [...base.statements, {
        type: "choice", id: "passage", at: atMoment("open"),
        groups: [{
          id: "clear",
          when: {
            type: "within",
            measure: { type: "coordinate", coordinate: { body: "barrier", of: "hinge", axis: "lift" } },
            within: { least: 60 },
          },
          statements: [momentAt("cross", 3)],
        }, { id: "wait", statements: [momentAt("cross", 4)] }],
      }],
    };
  };
  const compile = (owner: Pick<IAutoMovieCompilerPin, "staging">) =>
    owner.staging.compile({ staging: "barrier" });
  function cold(angle: number, group: string, second: number) {
    using session = new AutoMovieCompiler();
    assert.ok(session.add(source(angle)).success);
    const result = compile(session);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const crossed = result.value.motion.instants.filter(({ statement }) => statement.path.at(-1) === "cross");
    assert.deepEqual(crossed, [{ statement: { path: ["passage", group, "cross"], passes: [] }, second }]);
    return result;
  }
  const clear = cold(80, "clear", 3);
  const wait = cold(30, "wait", 4);
  const trial = AutoMovieCompiler.createJobTrial({ attempts: 0 });
  using session = new AutoMovieCompiler({ trial: () => trial });
  assert.ok(session.add(source(80)).success);
  assert.deepEqual(compile(session), clear);
  assert.equal(trial.usage().exceeded, "attempts");
  assert.ok(trial.usage().spent.drafts > 0);
  assert.ok(trial.usage().spent.attempts > 0);
  assert.ok(trial.usage().spent.occurrences > 0);
  const pin = session.pin();
  try {
    assert.ok(session.update(source(30)).success);
    assert.deepEqual(compile(session), wait);
    const before = trial.usage().spent;
    assert.deepEqual(compile(session), wait);
    const after = trial.usage().spent;
    for (const key of ["attempts", "renewals", "drafts", "occurrences", "boundaries"] as const)
      assert.equal(after[key], before[key], key);
    assert.deepEqual(compile(pin), clear);
    assert.ok(session.update(source(80)).success);
    assert.deepEqual(compile(session), clear);
  } finally {
    pin.release();
  }
});

test("a staging charges its clock and legs only when played and survives the trial ceiling", () => {
  const trial = AutoMovieCompiler.createJobTrial({ boundaries: 0 });
  using measured = new AutoMovieCompiler({ trial: () => trial });
  using plain = new AutoMovieCompiler();
  const source = createBarrierStaging({ angle: 80, end: 10 });
  assert.ok(measured.add(source).success);
  assert.ok(plain.add(source).success);
  const expected = plain.staging.compile({ staging: "barrier" });
  assert.ok(expected.success);
  const read = () => measured.staging.compile({ staging: "barrier" });
  assert.deepEqual(read(), expected);
  const before = trial.usage();
  assert.equal(before.exceeded, "boundaries");
  assert.ok(before.spent.boundaries >= 2);
  assert.ok(before.spent.occurrences >= source.statements.length + 1);
  assert.deepEqual(read(), expected);
  const after = trial.usage();
  assert.equal(after.spent.boundaries, before.spent.boundaries);
  assert.equal(after.spent.occurrences, before.spent.occurrences);
  assert.equal(after.spent.attempts, before.spent.attempts);
});

test("successive child groups keep separate live, retained and admission peaks", () => {
  const parent = AutoMovieCompiler.createJobTrial();
  function group(retained: number, live: number, admission: number): void {
    const lease = parent.beginChild();
    const child = AutoMovieCompiler.createJobTrial(lease.limits);
    child.sample("retained", retained);
    child.reserve(live)();
    child.reserve(admission, "admission")();
    lease.finish(child.usage());
    lease.finish(undefined);
  }
  parent.sample("retained", 4);
  const release = parent.reserve(3);
  const leave = parent.reserve(6, "admission");
  group(2, 1, 2);
  release();
  leave();
  parent.sample("retained", 0);
  group(5, 4, 7);
  const usage = parent.usage();
  assert.deepEqual([usage.peak.live, usage.peak.retained, usage.peakReserved], [10, 6, 8]);
  assert.deepEqual([usage.live, usage.reserved, usage.allocated, usage.incomplete], [0, 0, 8, false]);
});

test("child work spends the remainder once and overlaps parent peaks until exit", () => {
  const parent = AutoMovieCompiler.createJobTrial({ attempts: 3, live: 13, retained: 7 });
  parent.debit("attempts");
  parent.sample("retained", 2);
  const child = parent.beginChild();
  assert.equal(child.limits.attempts, 2);
  assert.equal(child.limits.retained, 5);
  assert.equal(child.limits.live, 11);
  assert.equal(parent.usage().incomplete, true);
  const nested = AutoMovieCompiler.createJobTrial(child.limits);
  nested.debit("attempts", 2);
  nested.dispatch("writes");
  nested.sample("retained", 4);
  nested.sample("rss", 99);
  nested.reserve(5)();
  parent.reserve(3)();
  child.finish(JSON.parse(JSON.stringify(nested.usage())));
  child.finish(undefined);
  const usage = parent.usage();
  assert.equal(usage.incomplete, false);
  assert.equal(usage.exceeded, "live");
  assert.deepEqual(usage.peak, { retained: 6, live: 14, rss: 99 });
  assert.equal(usage.spent.attempts, 3);
  assert.equal(usage.spent.operations, 1);
  assert.equal(usage.spent.writes, 1);
  assert.equal(usage.allocated, 8);
  assert.equal(usage.live, 0);
});

test("a lost grandchild disqualifies the trial without erasing its parent's work", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const child = trial.beginChild();
  const nested = AutoMovieCompiler.createJobTrial(child.limits);
  nested.debit("attempts", 3);
  nested.reserve(7)();
  nested.beginChild().finish(undefined);
  child.finish(nested.usage());
  assert.equal(trial.usage().incomplete, true);
  assert.equal(trial.usage().spent.attempts, 3);
  assert.equal(trial.usage().peak.live, 7);
  assert.equal(trial.debit("attempts"), false);
});

test("absent, malformed and unbalanced child reports disqualify only the trial", () => {
  const good = AutoMovieCompiler.createJobTrial().usage();
  for (const report of [undefined, {}, { ...good, live: 1 }, { ...good, limits: {} },
    { ...good, peak: { ...good.peak, retained: 1 } },
    { ...good, peak: { ...good.peak, rss: good.limits.rss + 1 } },
    { ...good, spent: { ...good.spent, attempts: good.limits.attempts + 1 } },
    { ...good, spent: { ...good.spent, dependencies: -1 } }]) {
    const trial = AutoMovieCompiler.createJobTrial();
    trial.beginChild().finish(report);
    assert.equal(trial.usage().incomplete, true);
    assert.equal(trial.debit("attempts"), false);
  }
});

test("overlapping sessions replace their own retained bytes and count transient peaks once", () => {
  const trial = AutoMovieCompiler.createJobTrial({ retained: 10, live: 14 });
  const a = {};
  const b = {};
  trial.sample("retained", 6, a);
  trial.sample("retained", 4, b, 8);
  trial.sample("retained", 3, a);
  assert.equal(trial.usage().exceeded, null);
  assert.deepEqual(trial.usage().peak, { retained: 10, live: 14, rss: 0 });
  const release = trial.reserve(8);
  assert.equal(trial.usage().exceeded, "live");
  assert.equal(trial.usage().peak.live, 15);
  release();
});

test("scratch and a child see both running record stores before either eviction", () => {
  const trial = AutoMovieCompiler.createJobTrial({ retained: 0 });
  const outer = createDatabase({ capacity: 0, trial: () => trial });
  const inner = createDatabase({ capacity: 0, trial: () => trial });
  try {
    const first = query(outer, "outerView", () => new Uint8Array(200).subarray(1, 129));
    const second = query(inner, "innerView", () => new Uint8Array(400).subarray(2, 258));
    const scratch = 1 << 20;
    let simultaneous = 0;
    read(outer, (one) => {
      assert.equal(first(one, "first").byteLength, 128);
      assert.ok(outer.memory().retained >= 128);
      read(inner, (two) => {
        assert.equal(second(two, "second").byteLength, 256);
        assert.ok(inner.memory().retained >= 256);
        assert.equal(trial.usage().live, 0);
        assert.ok(trial.usage().allocated >= 128 + 256);
        simultaneous = outer.memory().retained + inner.memory().retained + scratch;
        const release = trial.reserve(scratch);
        try {
          assert.equal(trial.usage().peak.live, simultaneous);
          const child = trial.beginChild();
          assert.equal(child.limits.live, trial.usage().limits.live - simultaneous);
          child.finish(AutoMovieCompiler.createJobTrial(child.limits).usage());
        } finally {
          release();
        }
      });
      assert.equal(inner.memory().retained, 0);
    });
    assert.equal(outer.memory().retained, 0);
    assert.equal(trial.usage().peak.retained, 0);
    assert.equal(trial.usage().exceeded, null);
    const release = trial.reserve(simultaneous + 1);
    assert.equal(trial.usage().peak.live, simultaneous + 1);
    release();
    assert.equal(trial.usage().live, 0);
  } finally {
    inner.close();
    outer.close();
  }
});

test("a fresh trial sees pinned declarations and releases projected copies after a throw", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  let selected: typeof trial | undefined;
  const db = createDatabase({ trial: () => selected });
  const bytes = new Uint8Array([1, 3, 5, 7]);
  const base = box();
  const model = { ...base, draw: { ...base.draw, samples: new Map([["copy", bytes]]) } };
  try {
    assert.ok(db.submit("", [model]).success);
    assert.ok(db.memory().inputs > 0);
    selected = trial;
    const pin = db.pin("");
    try {
      assert.equal(trial.usage().peak.retained, db.memory().inputs);
      assert.throws(() => read(db, (context) => {
        const member = context.member("model", "box")!;
        const draw = member.child("draw")!.value as typeof model.draw;
        assert.deepEqual(draw.samples.get("copy"), bytes);
        assert.equal(trial.usage().live, bytes.byteLength);
        throw new Error("projection rejected");
      }), /projection rejected/u);
      // Three fields, one map entry and the view-to-backing link are copied.
      // Two more slots pair the source backing with its clone.
      assert.equal(trial.usage().allocated, bytes.byteLength + 8 * (3 + 2 + 1 + 2));
      assert.equal(trial.usage().live, 0);
    } finally {
      pin.release();
    }
  } finally {
    db.close();
  }
});

test("one detached backing spans aliased projections and one encoding survives repeated reads", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const fetch = query(db, "smallEncoding", () => ({ n: 5 }));
    const inspect = query(db, "inspectEncoding", (context, key) => {
      const item = fetch(context, key);
      const kept = db.store.kept.get(item);
      assert.ok(kept);
      const before = trial.usage().allocated;
      const encoding = kept.bytes;
      assert.ok(encoding?.length);
      assert.equal(kept.bytes, encoding);
      // The writer opens one 256-byte buffer. The kept encoding is an exact copy of its used part.
      assert.equal(trial.usage().allocated - before, 256 + encoding.length);
      return item.n;
    });
    read(db, (context) => {
      const backing = new ArrayBuffer(17);
      const source = { one: new Uint8Array(backing, 1, 4), two: new DataView(backing, 2, 2) };
      const copy = cloneProjection(db.store, source) as typeof source;
      assert.notEqual(copy.one.buffer, backing);
      assert.equal(copy.one.buffer, copy.two.buffer);
      assert.equal(trial.usage().live, 17);
      // Two fields, two view-to-backing links and one pair of backings.
      assert.equal(trial.usage().allocated, 17 + 8 * (2 + 2 + 2));
      assert.equal(inspect(context, "small"), 5);
      assert.equal(trial.usage().live, 17);
    });
    assert.equal(trial.usage().live, 0);
  } finally {
    db.close();
  }
});

test.each([8, 16])("a projection queues each owner once for %i aliased slots", (count) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const bytes = Uint8Array.of(1, 2, 3, 4);
    const view = new DataView(bytes.buffer, 1, 2);
    const rows = Array.from({ length: count }, () => bytes);
    const source = { rows, links: new Map([[view, rows]]) };
    read(db, () => {
      const before = trial.usage();
      const copy = cloneProjection(db.store, source) as typeof source;
      const after = trial.usage();
      // Record, list, map, two views and one shared backing.
      assert.equal(after.spent.dependencies - before.spent.dependencies, 6);
      // The two record fields, two map slots and two view-to-backing links.
      assert.equal(after.spent.traversed - before.spent.traversed, 8 * (count + 6) + 4);
      // The slots and the pair of backings are released with the call.
      assert.equal(after.allocated - before.allocated, 8 * (count + 6 + 2) + 4);
      assert.equal(after.live - before.live, 4);
      assert.deepEqual(copy, source);
      const [key] = copy.links.keys();
      assert.ok(key);
      assert.equal(copy.links.get(key), copy.rows);
      assert.ok(copy.rows.every((row) => row === copy.rows[0]));
      key.setUint8(0, 9);
      assert.equal(copy.rows[0]![1], 9);
      assert.equal(bytes[1], 2);
      assert.throws(() => cloneProjection(db.store, { source, invalid: () => 0 }), { name: "DataCloneError" });
      // The outer record adds its two fields.
      assert.equal(trial.usage().allocated - after.allocated, 8 * (count + 6 + 2 + 2) + 4);
      assert.equal(trial.usage().live, after.live);
    });
    assert.equal(trial.usage().live, 0);
  } finally {
    db.close();
  }
});

test.each([false, true])("public handouts copy one repeated binary and return its reservation, frozen %s", (frozen) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const bytes = new Uint8Array([8, 3, 5]);
    const fetch = db.register<string, { first: Uint8Array; again: Uint8Array }, never>({
      name: "handout", frozen,
      execute: () => ({ success: true, value: { first: bytes, again: bytes } }),
    });
    read(db, (context) => {
      const initial = fetch(context, { input: "view" });
      assert.ok(initial.success);
      assert.equal(initial.value.first, initial.value.again);
      initial.value.first[0] = 0;
      const before = trial.usage().allocated;
      const warm = fetch(context, { input: "view" });
      assert.ok(warm.success);
      assert.equal(warm.value.first, warm.value.again);
      assert.equal(warm.value.first[0], 8);
      assert.equal(trial.usage().allocated - before, 3);
      assert.equal(trial.usage().live, 0);
    });
  } finally {
    db.close();
  }
});

test.each([8, 16])("a frozen handout reads %i mutable slots once and preserves shared views", (count) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    const first = Uint8Array.of(4, 5, 6);
    const second = new Uint8Array(first.buffer);
    const values = Array.from({ length: count }, (_, i) => i % 2 ? first : second);
    let reads = 0;
    const rows = new Proxy(values, {
      get(target, name, receiver) {
        if (typeof name === "string" && /^\d+$/u.test(name)) ++reads;
        return Reflect.get(target, name, receiver);
      },
    });
    const fixed = Object.freeze([42, 43]);
    const key = new Map([[first, rows]]);
    const source = { rows, key, fixed, ["__proto__"]: first };
    const fetch = db.register<string, typeof source, never>({
      name: "shared-handout", settled: true, frozen: true,
      execute: () => ({ success: true, value: source }),
    });
    read(db, (context) => {
      const initial = fetch(context, { input: "" });
      assert.ok(initial.success);
      initial.value.rows[0]![0] = 99;
      initial.value.key.clear();
      reads = 0;
      const before = trial.usage();
      const warm = fetch(context, { input: "" });
      const after = trial.usage();
      assert.ok(warm.success);
      assert.equal(reads, count);
      assert.equal(after.allocated - before.allocated, 6);
      assert.equal(after.live, before.live);
      const value = warm.value;
      assert.equal(value.fixed, fixed);
      assert.equal(value.key.get(value.rows[1]!), value.rows);
      assert.equal(value.rows[1], value.rows[3]);
      assert.equal(value.rows[0]![0], 4);
      assert.notEqual(value.rows[0]!.buffer, value.rows[1]!.buffer);
      assert.equal(value["__proto__"], value.rows[1]);
      assert.equal(Object.getPrototypeOf(value), Object.prototype);
    });
  } finally {
    db.close();
  }
});

test.each([8, 16])("an ordinary handout detaches %i slots in one walk with and without a trial", (count) => {
  const trial = AutoMovieCompiler.createJobTrial();
  let active: typeof trial | undefined;
  const db = createDatabase({ trial: () => active });
  try {
    const bytes = Uint8Array.of(1, 2, 3);
    const view = new Uint8Array(bytes.buffer);
    let visits = 0;
    const rows = new Proxy(Array.from({ length: count }, (_, i) => i % 2 ? bytes : view), {
      get(target, name, receiver) {
        if (typeof name === "string" && /^\d+$/u.test(name)) ++visits;
        return Reflect.get(target, name, receiver);
      },
    });
    const sparse = new Array<number | undefined>(3);
    sparse[1] = undefined;
    const fixed = Object.freeze([3, 4]);
    const dictionary = { ["__proto__"]: bytes };
    Object.setPrototypeOf(dictionary, null);
    const source = { rows, sparse, fixed, dictionary, links: new Map([[view, rows]]) };
    const fetch = db.register<null, typeof source, never>({
      name: "ordinary-handout", settled: true,
      execute: () => ({ success: true, value: source }),
    });
    const ask = () => read(db, (context) => fetch(context, { input: null }));
    const initial = ask();
    assert.ok(initial.success);
    initial.value.rows[0]![0] = 9;
    initial.value.links.clear();
    visits = 0;
    const ordinary = ask();
    assert.ok(ordinary.success);
    assert.equal(visits, count);
    // A separate discovery walk over the same list exceeds the bound.
    assert.equal(Object.values(rows).length, count);
    assert.equal(visits, 2 * count);
    active = trial;
    visits = 0;
    const measured = ask();
    assert.ok(measured.success);
    assert.equal(visits, count);
    assert.deepEqual(measured, ordinary);
    assert.equal(trial.usage().allocated, 6);
    assert.equal(trial.usage().live, 0);
    const value = measured.value;
    assert.notEqual(value.fixed, fixed);
    assert.equal(Object.isFrozen(value.fixed), false);
    assert.equal(Object.hasOwn(value.sparse, 0), false);
    assert.equal(Object.hasOwn(value.sparse, 1), true);
    assert.equal(value.rows[0]![0], 1);
    assert.equal(value.rows[0], value.rows[2]);
    assert.notEqual(value.rows[0]!.buffer, value.rows[1]!.buffer);
    assert.equal(value.links.get(value.rows[0]!), value.rows);
    assert.equal(Object.getPrototypeOf(value.dictionary), Object.prototype);
    assert.equal(value.dictionary["__proto__"], value.rows[1]);
    value.rows[1]![1] = 99;
    assert.deepEqual(ask(), ordinary);
  } finally {
    db.close();
  }
});

test.each([false, true])("failed delivery releases earlier distinct copies without reading a skipped field, frozen %s", (frozen) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    read(db, () => {
      const before = trial.usage();
      const value = {
        first: new Uint8Array(5),
        second: new Uint8Array(7),
        get stop(): never {
          assert.equal(trial.usage().live - before.live, 12);
          throw new Error("delivery stopped");
        },
        get skipped(): never { return assert.fail("read after delivery stopped"); },
      };
      const answer = { success: true, value } as const;
      const spine = frozen ? new Set<object>([answer, value]) : null;
      assert.throws(() => copyAnswer(db.store, answer, spine), /delivery stopped/u);
      assert.equal(trial.usage().live, before.live);
      assert.equal(trial.usage().allocated - before.allocated, 12);
    });
  } finally {
    db.close();
  }
});

test.each([8, 16])("an edit compares the reached byte and word prefixes in %i bytes", (count) => {
  function changed(at: number): number {
    const trial = AutoMovieCompiler.createJobTrial({ traversed: count });
    using compiler = new AutoMovieCompiler({ trial: () => trial });
    const extra = new Uint8Array(count);
    const declared = { ...box(), extra };
    assert.ok(compiler.add(declared).success);
    const before = trial.usage();
    assert.equal(before.exceeded, null);
    extra[at] = 1;
    const edited = compiler.update(declared);
    assert.ok(edited.success && edited.value);
    const after = trial.usage();
    assert.equal(after.exceeded, "traversed");
    assert.equal(after.live, 0);
    assert.equal(compiler.update(declared).value, false);
    return after.spent.traversed - before.spent.traversed;
  }
  // At the first difference the raw comparison reads one byte on each
  // side, then field retention reads one word on each side.
  assert.equal(changed(count - 1) - changed(0), 4 * count - 10);
});

test("edits charge visible bytes, equal comparisons and copies before refusal", () => {
  const trial = AutoMovieCompiler.createJobTrial({ traversed: 21 });
  using compiler = new AutoMovieCompiler({ trial: () => trial });
  const storage = new ArrayBuffer(5);
  const declared = { ...box(), slice: new Uint8Array(storage, 1, 2), whole: storage };
  const listBytes = 8 * declared.parts.length;
  assert.equal(listBytes, 8);
  assert.ok(compiler.add(declared).success);
  assert.equal(trial.usage().allocated - listBytes, 7);
  assert.equal(trial.usage().live, 0);
  assert.equal(compiler.update(declared).value, false);
  assert.equal(trial.usage().spent.traversed, 21);
  assert.equal(trial.usage().allocated - listBytes, 7);
  assert.equal(trial.usage().exceeded, null);
  const bad = { ...declared, id: "bad", unsupported: () => 1 };
  const refused = compiler.add(bad);
  assert.ok(!refused.success);
  assert.equal(trial.usage().exceeded, "traversed");
  // The refused edit reserves its buffers again, and each slot of the findings that it hands over.
  const slotsOf = (item: unknown): number => item !== null && typeof item === "object"
    ? Object.values(item).reduce((sum: number, one: unknown) => sum + 1 + slotsOf(one), 0)
    : 0;
  assert.equal(trial.usage().allocated - 2 * listBytes, 14 + 8 * slotsOf(refused.errors));
  assert.equal(trial.usage().live, 0);
});

test("a dependency breach leaves compilation, edits and pinned answers intact", () => {
  const first = AutoMovieCompiler.createJobTrial({ dependencies: 0 });
  const next = AutoMovieCompiler.createJobTrial();
  let current: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using measured = new AutoMovieCompiler({ trial: () => current });
  using control = new AutoMovieCompiler();
  const read = (owner: Pick<IAutoMovieCompilerPin, "model">) =>
    owner.model.product("box", { type: "restExtent" });
  assert.ok(measured.add(box()).success);
  assert.ok(control.add(box()).success);
  const original = read(control);
  assert.ok(original.success);
  current = first;
  assert.deepEqual(read(measured), original);
  const before = first.usage();
  assert.equal(before.exceeded, "dependencies");
  assert.ok(before.spent.dependencies > 1);
  assert.ok(before.peak.retained > 0);
  const pin = measured.pin();
  const pinned = first.usage();
  try {
    assert.equal(pinned.live, before.live);
    assert.equal(pinned.exceeded, before.exceeded);
    current = next;
    assert.ok(measured.update(box(4)).success);
    assert.ok(control.update(box(4)).success);
    const changed = read(control);
    assert.notDeepEqual(changed, original);
    assert.deepEqual(read(measured), changed);
    const spent = next.usage().spent.dependencies;
    assert.ok(spent > 0);
    assert.deepEqual(read(pin), original);
    assert.ok(next.usage().spent.dependencies > spent);
    assert.ok(next.usage().peak.retained > before.peak.retained);
    assert.equal(next.usage().exceeded, null);
    assert.deepEqual(first.usage(), pinned);
  } finally {
    pin.release();
  }
});

test.each(debits)("nested work cannot reset the %s allowance", (resource): void => {
  const trial = AutoMovieCompiler.createJobTrial({ [resource]: 3 });
  assert.ok(trial.debit(resource, 2));
  const before = trial.usage();
  assert.ok(trial.debit(resource));
  assert.equal(trial.usage().spent[resource], 3);
  assert.equal(trial.debit(resource), false);
  assert.equal(trial.usage().exceeded, resource);
  assert.equal(before.spent[resource], 2);
  assert.equal(before.exceeded, null);
  assert.equal(trial.debit("operations"), false);
});

test("unsafe work and enlarged ceilings disqualify the trial", (): void => {
  assert.throws(() => AutoMovieCompiler.createJobTrial({ live: 2_147_483_649 }), RangeError);
  for (const count of [NaN, Infinity, 1.5, -1, Number.MAX_SAFE_INTEGER + 1]) {
    const trial = AutoMovieCompiler.createJobTrial();
    assert.equal(trial.debit("dependencies", count), false);
    assert.equal(trial.usage().exceeded, "dependencies");
    assert.equal(trial.usage().spent.dependencies, 0);
    const session = AutoMovieCompiler.createJobTrial();
    session.sample("retained", 2, {}, count);
    session.reserve(3)();
    assert.equal(session.usage().exceeded, "live");
    assert.deepEqual(session.usage().peak, { retained: 2, live: 5, rss: 0 });
    const processTrial = AutoMovieCompiler.createJobTrial();
    processTrial.sample("rss", count);
    processTrial.sample("rss", 7);
    assert.equal(processTrial.usage().exceeded, "rss");
    assert.equal(processTrial.usage().peak.rss, 7);
  }
});

test.each(["retained", "rss"] as const)("the %s high water survives a later smaller observation", (kind) => {
  const trial = AutoMovieCompiler.createJobTrial({ [kind]: 8 });
  trial.sample(kind, 7);
  trial.sample(kind, 8);
  assert.equal(trial.usage().exceeded, null);
  trial.sample(kind, 9);
  trial.sample(kind, 0);
  assert.equal(trial.usage().exceeded, kind);
  assert.equal(trial.usage().peak[kind], 9);
});

test("a repeated decision takes one fallback even after a different decision intervenes", (): void => {
  const trial = AutoMovieCompiler.createJobTrial({ renewals: 4 });
  assert.equal(trial.renew("a", "first"), "retry");
  assert.equal(trial.renew("b", "first"), "retry");
  assert.equal(trial.renew("a", "second"), "retry");
  assert.equal(trial.renew("a", "first"), "fallback");
  assert.equal(trial.renew("a", "third"), "stop");
  assert.equal(trial.usage().exceeded, null);
  assert.equal(trial.renew("b", "new"), "fallback");
  assert.equal(trial.renew("b", "again"), "stop");
  const { spent, exceeded } = trial.usage();
  assert.equal(spent.renewals, 5);
  assert.equal(spent.fallbacks, 2);
  assert.equal(exceeded, "renewals");
});

test("overlapping views keep a single backing charge through detachment", (): void => {
  const trial = AutoMovieCompiler.createJobTrial({ live: 10, retained: 3, rss: 15 });
  const buffer = new ArrayBuffer(6);
  const release = trial.hold(new Uint8Array(buffer, 1, 4).buffer);
  const unpin = trial.hold(new Uint8Array(buffer, 2, 2).buffer);
  trial.sample("retained", 3);
  trial.sample("rss", 15);
  const first = trial.reserve(1);
  release();
  release();
  assert.deepEqual(trial.usage().peak, { live: 10, retained: 3, rss: 15 });
  assert.equal(trial.usage().exceeded, null);
  const second = trial.reserve(1);
  assert.equal(trial.usage().exceeded, "live");
  assert.equal(trial.usage().peak.live, 11);
  structuredClone(buffer, { transfer: [buffer] });
  unpin();
  assert.equal(trial.usage().live, 2);
  first();
  second();
  assert.equal(trial.usage().live, 0);
  assert.equal(trial.usage().allocated, 2);
});

test("simultaneous sessions publish only the verified current generation", async () => {
  using first = new AutoMovieCompiler();
  using other = new AutoMovieCompiler();
  const trial = AutoMovieCompiler.createJobTrial();
  const replacement = AutoMovieCompiler.createJobTrial();
  const storage = createStorage();
  let ready!: () => void;
  let resume!: () => void;
  const entered = new Promise<void>((resolve) => { ready = resolve; });
  const pending = new Promise<void>((resolve) => { resume = resolve; });
  const original: IAutoMovieCompilerJobRequest = {
    trial, storage, name: "race", identity: "input", sdkIdentity: "sdk", maximumBytes: 1,
    async run() { return { identity: "input", bytes: Uint8Array.of(1) }; },
    async verify() {
      ready();
      await pending;
      return null;
    },
  };
  const late = first.runJob(original);
  await entered;
  const next = await other.runJob({
    ...original, trial: replacement, replace: true,
    async run() { return { identity: "input", bytes: Uint8Array.of(2) }; },
    verify: () => null,
  });
  assert.ok(next.success);
  assert.deepEqual(next.value.bytes, Uint8Array.of(2));
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [2, 1]);
  assert.deepEqual([replacement.usage().live, replacement.usage().reserved], [0, 0]);
  resume();
  const stale = await late;
  assert.ok(!stale.success);
  assert.deepEqual(stale.errors.map(({ kind }) => kind), ["stale"]);
  assert.deepEqual([...storage.objects.values()].map(({ bytes }) => [...bytes]), [[2]]);
  assert.equal(trial.usage().spent.handouts, 0);
  assert.equal(replacement.usage().spent.handouts, 1);
  assert.equal(trial.usage().spent.joins + replacement.usage().spent.joins, 0);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test.each([2, 4])("one outer request owns %i nested rebuilds, including refused candidates", async (count) => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({ attempts: 2 * count });
  const outer: IAutoMovieCompilerJobRequest = {
    trial, storage, name: "outer", identity: "outer", sdkIdentity: "sdk", maximumBytes: 1,
    verify: () => null,
    async run() {
      for (let index = 0; index < count; ++index) {
        const identity = String(index);
        const address = AutoMovieCompiler.jobAddress("nested", identity, "sdk");
        storage.objects.set(address, { generation: "old", size: 1, bytes: Uint8Array.of(0) });
        const answer = await compiler.runJob({
          trial, storage, name: "nested", identity, sdkIdentity: "sdk", maximumBytes: 1,
          verify: (bytes) => bytes[0] ? null : "damaged",
          async run() {
            return { identity, bytes: Uint8Array.of(index + 1) };
          },
        });
        assert.ok(answer.success);
        assert.deepEqual(answer.value.bytes, Uint8Array.of(index + 1));
        assert.deepEqual(answer.warnings?.map(({ kind }) => kind), ["storage"]);
        assert.match(answer.warnings![0]!.reason, /damaged/u);
      }
      return { identity: "outer", bytes: Uint8Array.of(9) };
    },
  };
  const [first, peer] = await Promise.all([compiler.runJob(outer), compiler.runJob(outer)]);
  assert.ok(first.success && peer.success);
  assert.deepEqual(first.value.bytes, Uint8Array.of(9));
  assert.deepEqual(peer, first);
  assert.notEqual(first.value.bytes.buffer, peer.value.bytes.buffer);
  const { spent, exceeded, live, reserved, peakReserved } = trial.usage();
  assert.equal(exceeded, "attempts");
  assert.equal(spent.occurrences, count + 2);
  assert.equal(spent.joins, 1);
  assert.equal(spent.reads, count + 1);
  assert.equal(spent.fallbacks, count);
  assert.equal(spent.attempts, 2 * count + 1);
  assert.equal(spent.builds, count + 1);
  assert.equal(spent.verifications, 2 * count + 1);
  assert.equal(spent.publications, count + 1);
  assert.equal(spent.handouts, count + 2);
  assert.equal(peakReserved, 2);
  assert.deepEqual([live, reserved], [0, 0]);
});

test("a request trial samples retained bytes with pinned roots and keeps peaks monotone after unpin", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  const samples: { readonly kind: "retained" | "rss"; readonly bytes: number; readonly owner: object | undefined }[] = [];
  const forward: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    sample(kind, bytes, owner, peakBytes) {
      samples.push({ kind, bytes, owner });
      return trial.sample(kind, bytes, owner, peakBytes);
    },
  };
  let active: typeof trial | undefined;
  const db = createDatabase({ trial: () => active === undefined ? undefined : forward });
  try {
    assert.ok(db.submit("", [box()]).success);
    const pin = db.pin("");
    assert.ok(db.submit("", { update: [box(4)] }).success);
    const extent = query(db, "extent", (context) => context.member("model", "box")?.field("id")?.value);
    read(db, (context) => extent(context, ""));
    active = trial;
    read(db, (context) => extent(context, ""));
    const memory = db.memory();
    const expected = memory.inputs + memory.pinned + memory.retained;
    assert.ok(memory.pinned > 0);
    assert.equal(trial.usage().peak.retained, expected);
    assert.equal(trial.usage().live, 0);
    const ownerSamples = samples.filter(({ kind, bytes }) => kind === "retained" && bytes === expected);
    assert.ok(ownerSamples.length > 0);
    const before = trial.usage().peak.retained;
    pin.release();
    read(db, (context) => extent(context, ""));
    assert.equal(trial.usage().peak.retained, before);
    assert.equal(db.memory().pinned, 0);
    const afterMemory = db.memory();
    const afterExpected = afterMemory.inputs + afterMemory.pinned + afterMemory.retained;
    assert.ok(samples.some(({ kind, bytes }) => kind === "retained" && bytes === afterExpected));
    assert.equal(trial.usage().live, 0);
  } finally {
    db.close();
  }
  const retained = samples.filter(({ kind }) => kind === "retained");
  assert.ok(retained.length > 0);
  assert.equal(trial.usage().live, 0);
  assert.equal(trial.usage().reserved, 0);
});

test("a bounded drafts ceiling stops before writing another staging draft", () => {
  const trial = AutoMovieCompiler.createJobTrial({ drafts: 0 }, "bounded");
  using session = new AutoMovieCompiler({ trial: () => trial });
  const base = createBarrierStaging({ angle: 80, end: 5 });
  const staging: IAutoMovieStaging = {
    ...base,
    statements: [...base.statements, {
      type: "choice", id: "passage", at: atMoment("open"),
      groups: [{
        id: "clear",
        when: {
          type: "within",
          measure: { type: "coordinate", coordinate: { body: "barrier", of: "hinge", axis: "lift" } },
          within: { least: 60 },
        },
        statements: [momentAt("cross", 3)],
      }, { id: "wait", statements: [momentAt("cross", 4)] }],
    }],
  };
  assert.ok(session.add(staging).success);
  assert.throws(() => session.staging.compile({ staging: "barrier" }), (error: unknown) =>
    error instanceof Error && error.name === "TrialExhausted" &&
    error.message.includes("stopped at drafts") && error.message.includes("a staging play"));
  assert.equal(trial.usage().exceeded, "drafts");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});
