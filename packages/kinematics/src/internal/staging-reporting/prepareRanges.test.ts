import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import type { ICubicEvidence } from "../least-work/ICubicEvidence";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playSquat } from "../test/playSquat";
import { playStated } from "../test/playStated";
import { coordinateLimits } from "./coordinateLimits";
import { prepareRanges } from "./prepareRanges";

test("a shorter reading shares the clipped extrema of both bounds and matches fresh rates", () => {
  const { staging, schedule, motion, pieces } = createContext(playSquat(), null);
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const props = {
    staging, schedule, pieces, reads, masses: [], clearances: [], wanted: [], last: null, interval: motion.interval,
  };
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check(props));
  for (const end of [0, 0.25, 1, 1.25]) {
    const next = { ...props, interval: { start: 0, end } };
    const kept = acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...next, last: { ...props, checked } }));
    const fresh = acceptStaged(AutoMovieKinematicsBaseChecking.check(next));
    assert.deepEqual(kept, fresh);
    assert.deepEqual(acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...next, beside: [{ ...props, checked }] })), fresh);
    const cut = kept.answers.requirements.flatMap(({ parts }) =>
      parts?.flatMap(({ range }) => range && range.start + range.seconds === end ? [range] : []) ?? []);
    assert.equal(cut.length, 8);
    assert.equal(new Set(cut).size, 6);
    assert.equal(kept.ranges!.filter(({ start, seconds }) => start + seconds === end).length, 6);
  }
});

test("a shorter reading shares no time allowance with a lone phase start", () => {
  const rig = drawChain("arm", [{ length: 1, freedom: { speed: 100 } }]);
  for (const speed of [100, 100.05]) {
    const { staging, schedule, motion, pieces } = createContext(playStated({
      end: 1, statements: [], bodies: [{ id: "arm", fixed: true, rig, values: { "joint-1.turn": [0, speed, 0, 0] } }],
    }), null);
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const props = {
      staging, schedule, pieces, reads, masses: [], clearances: [], wanted: [], last: null, interval: motion.interval,
    };
    const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check(props));
    const next = { ...props, interval: { start: 0, end: 0 } };
    const fresh = acceptStaged(AutoMovieKinematicsBaseChecking.check(next));
    const speeds = (look: typeof fresh) => look.violations.filter(({ of }) => of.type === "limit" && of.field === "speed");
    assert.deepEqual(speeds(checked), []);
    assert.equal(speeds(fresh).length, speed > 100 ? 1 : 0);
    for (const history of [{ last: { ...props, checked } }, { beside: [{ ...props, checked }] }])
      assert.deepEqual(acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...next, ...history })), fresh);
  }
});

test("two slides share four position ranges and carry twelve raw extrema into the report", (): void => {
  const context = createContext(playSquat(), null);
  const { staging, schedule, motion, pieces } = context;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    staging, schedule, pieces, reads, masses: [], clearances: [], wanted: [], last: null, interval: motion.interval,
  }));
  const ranges = checked.ranges!;
  const requests = checked.answers.requirements.flatMap(({ parts }) => parts?.flatMap(({ range }) => range ?? []) ?? []);
  assert.equal(requests.length, 16);
  assert.equal(new Set(requests).size, 12);
  assert.equal(ranges.length, 12);
  for (const { raw, order } of ranges) {
    const limit = [0.125, 0.1875, 0.75][order]!;
    assert.equal(Math.max(Math.abs(raw.least), Math.abs(raw.greatest)), limit);
  }
  const reference = coordinateLimits(context, 1).map(({ field, kept, limit }) => ({ field, kept, limit }));
  assert.equal(reference.length, 8);
  const replay = (change: (row: ICubicEvidence) => ICubicEvidence): number => {
    let count = 0;
    const stored = prepareRanges(ranges.map((row) => ({
      ...change(row),
      get raw() {
        ++count;
        return row.raw;
      },
    })));
    const actual = coordinateLimits({ ...context, ranges: stored }, 1);
    assert.deepEqual(actual.map(({ field, kept, limit }) => ({ field, kept, limit })), reference);
    return count;
  };
  assert.equal(replay((row) => row), 12);
  for (const slot of [0, 1, 2, 3])
    assert.equal(replay((row) => row !== ranges[0] ? row : {
      ...row, coefficients: row.coefficients.map((value, i) => i !== slot ? value : value === 0 ? -value : value + 1),
    }), 11);
  for (const seconds of [0.5, 1.5])
    assert.equal(replay((row) => row === ranges[0] ? { ...row, seconds } : row), 11);
  assert.equal(replay((row) => ({ ...row, seconds: row.seconds + Number.EPSILON })), 0);
  assert.equal(replay((row) => ({ ...row, start: row.start + Number.EPSILON })), 0);
  assert.equal(replay((row) => ({ ...row, unit: "deg" })), 0);
  assert.equal(replay((row) => ({ ...row, coefficients: row.coefficients.map((value) => value + Number.EPSILON) })), 0);
  assert.equal(replay((row) => ({ ...row, order: row.order === 0 ? 2 : 0 })), 0);

  // The lower slide passes this limit within tolerance. Its raw minimum must
  // still open the report question, where the tolerance belongs.
  const half = staging.staging.tolerance.distance / 2;
  const lower = -0.125 + half;
  const changed = {
    ...staging,
    bodies: staging.bodies.map((body, index) => index !== 1 ? body : {
      ...body,
      rig: {
        ...body.rig,
        coordinates: body.rig.coordinates.map((one, slot) => slot === 0 ? { ...one, least: lower } : one),
      },
    }),
  };
  for (const basis of [context, { ...context, ranges: prepareRanges(ranges) }]) {
    const [first, second] = coordinateLimits({ ...basis, staging: changed }, 1);
    assert.equal(first!.kept, false);
    assert.equal(second!.kept, true);
    assert.ok(first!.ask(motion.interval)[0]!.question.tolerance > half);
  }
});
