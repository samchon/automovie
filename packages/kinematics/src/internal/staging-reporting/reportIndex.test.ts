import type {
  IAutoMovieStagingAnswer,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportCorrection,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { spanOf } from "../test/trial/spanOf";
import { prepareGrowth } from "./prepareGrowth";
import { prepareLoads } from "./prepareLoads";
import { reportHeld } from "./reportHeld";
import { reportLimits } from "./reportLimits";

function prepare(count: number) {
  const rig = createReachRig("arm", ["y"], 1, 0);
  const bodies = Array.from({ length: count }, (_, i) => ({ rig, id: "arm" + i, fixed: true }));
  const played = playStated({
    bodies, end: 1,
    statements: bodies.map(({ id }): IAutoMovieStagingStatement => ({
      type: "base", id: id + "base", body: id, pace: { type: "keyed" },
      during: spanOf(atMoment("start"), atMoment("last")),
      keys: [{ at: atMoment("start"), values: [{ of: "h0", axis: "turn", value: 0 }] }],
    })),
  });
  const context = createContext(played, null);
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging: played.staging }));
  return { context, reads, bodies, numberOf: played.numberOf };
}

test("both opposing place shifts survive cancellation in declaration order", () => {
  const during = spanOf(atMoment("start"), atMoment("last"));
  const played = playStated({
    end: 1, bodies: [{ id: "arm", rig: createReachRig("arm", ["y"], 1, 0), fixed: true }],
    statements: [
      { type: "base", id: "reach", body: "arm", pace: { type: "keyed" }, during,
        keys: [{ at: atMoment("start"), values: [{ of: "h0", axis: "turn", value: 0 }] }] },
      ...[0.01, 0, -0.01].map((x, i): IAutoMovieStagingStatement => ({
        type: "manner", id: "offset" + i, during, body: "arm", shift: { place: { x } },
        ...(i === 2 && { of: ["reach"] }),
      })),
    ],
  });
  const context = createContext(played, null);
  const [answer] = reportHeld({ context, held: [] }, played.numberOf("reach"), [], [{
    part: null, interval: { start: 0, end: 1 }, worst: 0.55,
    outcome: { type: "nearest", remains: { value: 0.01, unit: "m" }, against: [] },
  }]);
  assert.ok(answer?.outcome.type === "nearest");
  assert.deepEqual(answer.outcome.against, ["offset0", "offset2"].map((name) => ({
    type: "statement", statement: context.staging.statements[played.numberOf(name)]!.address,
  })));
});

test.each([4, 8])("one load reader serves %i requests and a supplied reader skips preparation", (count) => {
  const { context } = prepare(count);
  let gravity = 0;
  const watched = {
    ...context,
    staging: {
      ...context.staging,
      staging: { ...context.staging.staging, get gravity() { ++gravity; return context.staging.staging.gravity; } },
    },
  };
  const loads = prepareLoads(watched);
  assert.equal(gravity, 0);
  const reader = loads.measure;
  const supplied = prepareLoads(watched, reader);
  for (let i = 0; i < count; ++i) {
    assert.equal(loads.measure, reader);
    assert.equal(supplied.measure, reader);
  }
  assert.equal(gravity, 1);
});

test.each([4, 8])("unloaded sites on %i rigs share contact lookup without weighing anything", (count) => {
  const { context, reads } = prepare(count);
  const { staging, motion } = context;
  for (const rated of [true, false, true]) {
    let masses = 0;
    let gravity = 0;
    let scans = 0;
    const bodies = staging.bodies.map((body) => {
      const { rig } = body;
      const sites = rig.rig.sites!.map((site) => rated ? { ...site, load: 100, pull: 40 } : site);
      return { ...body, rig: { ...rig, rig: { ...rig.rig, sites } } };
    });
    const limits = reportLimits({
      context: {
        ...context,
        staging: {
          ...staging, bodies,
          staging: { ...staging.staging, get gravity() { ++gravity; return staging.staging.gravity; } },
        },
        motion: { ...motion, get relations() { ++scans; return motion.relations; } },
      },
      reads, held: [], wanted: [], get masses() { ++masses; return []; },
    }, { untested: [], violations: [] }, false);
    assert.deepEqual(limits, []);
    assert.deepEqual({ masses, gravity, scans }, { masses: 0, gravity: 0, scans: rated ? 1 : 0 });
  }
});

test.each([8, 16])("limit checks visit each handed violation once for %i bodies", (count) => {
  const { context, reads, bodies } = prepare(count);
  let visits = 0;
  const violations = bodies.map(({ id }, body): AutoMovieKinematicsBaseChecking.IViolation => ({
    of: { type: "limit", get body() { ++visits; return id; }, part: "base", field: "support", limit: { value: 0, unit: "m" } },
    statement: -1, bodies: Int32Array.of(body), interval: { start: 0, end: 1 }, worst: 0, remains: { value: body + 1, unit: "m" },
  }));
  const limits = reportLimits({ context, reads, held: [], masses: [], wanted: [] }, { untested: [], violations }, false);
  assert.equal(visits, count);
  assert.deepEqual(limits.map(({ limit }) => limit.body), bodies.map(({ id }) => id));
});

test("opponents from another edition use this reading's statement addresses and keep their passes", () => {
  const { context, numberOf } = prepare(2);
  const statement = numberOf("arm0base");
  const current = context.staging.statements[numberOf("arm1base")]!.address;
  const prior = structuredClone(current);
  const other = { ...prior, passes: [1] };
  const held: IAutoMovieStagingHeld[] = [{
    type: "nearest", reason: null, statement, second: 0.5,
    against: [prior, other].map((address) => ({ type: "statement", statement: address })),
  }];
  const [answer] = reportHeld({ context, held }, statement, [], [{
    part: null, interval: { start: 0, end: 1 }, worst: 0.5,
    outcome: { type: "nearest", remains: { value: 1, unit: "deg" }, against: [] },
  }]);
  assert.ok(answer?.outcome.type === "nearest");
  const [same, different] = answer.outcome.against;
  assert.ok(same?.type === "statement" && different?.type === "statement");
  assert.equal(same.statement, current);
  assert.equal(different.statement, other);
  const original = held[0]!.against[0]!;
  assert.ok(original.type === "statement");
  assert.equal(original.statement, prior);
});

test.each([8, 16])("held rows and shifting statements are indexed for %i missed answers", (count) => {
  const { context, numberOf } = prepare(count);
  const statement = numberOf("arm0base");
  let visits = 0;
  let scans = 0;
  const statements = context.staging.statements.map((one) => ({
    ...one, get statement() { ++scans; return one.statement; },
  }));
  const held = Array.from({ length: count }, (_, i): IAutoMovieStagingHeld => ({
    type: "nearest", reason: null, statement,
    get second() { ++visits; return (count - i) / count; },
    against: [{ type: "limit", body: "arm0", part: String(i), field: "range", limit: { value: 0, unit: "deg" } }],
  }));
  const answers = held.map((_, index): IAutoMovieStagingAnswer => ({
    part: null, interval: { start: 0, end: 1 }, worst: (index + 0.5) / count,
    outcome: { type: "nearest", remains: { value: 1, unit: "deg" }, against: [] },
  }));
  const result = reportHeld({ context: { ...context, staging: { ...context.staging, statements } }, held }, statement, [], answers);
  // At equal distance the earlier declared solve wins, even in reverse time order.
  assert.deepEqual(result.map(({ outcome }) => outcome.type === "nearest" && outcome.against), held.map(({ against }) => against).reverse());
  assert.ok(visits <= count * 2, String(visits));
  assert.ok(scans <= statements.length, String(scans));
});

test.each([8, 16])("growth reads corrections and possible coordinates once for %i bases", (count) => {
  const { context, reads, bodies, numberOf } = prepare(count);
  let rows = 0;
  let moves = 0;
  const corrections = bodies.map(({ id }): IAutoMovieStagingReportCorrection => ({
    get body() { ++rows; return id; }, coordinate: null, interval: { start: 0, end: 1 },
    most: null, turn: null, worst: null, for: [],
  }));
  const statements = reads.statements.map((one) => ({ ...one, get may() { ++moves; return one.may; } }));
  const growth = prepareGrowth(context, { ...reads, statements }, corrections);
  for (const { id } of bodies) assert.deepEqual(growth(numberOf(id + "base")), [{ type: "growth" }]);
  assert.equal(rows, count);
  assert.equal(moves, statements.length);
});
