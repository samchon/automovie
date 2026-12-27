import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import type { ICubicEvidence } from "../least-work/ICubicEvidence";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { readCubicEvidence } from "../motion-measuring/readCubicEvidence";
import { sourceCoordinate } from "../motion-measuring/sourceCoordinate";
import { sourceCubics } from "../motion-measuring/sourceCubics";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import { spanMeasure } from "../motion-measuring/spanMeasure";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playSquat } from "../test/playSquat";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { coordinateLimits } from "./coordinateLimits";
import { prepareRanges } from "./prepareRanges";

test("range evidence coverage follows the final coordinate through both report readers", (): void => {
  const context: IMeasureContext = createContext(playSquat(), null);
  const { staging, schedule, pieces, motion } = context;
  const { interval } = motion;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    staging, schedule, interval, pieces, reads, clearances: [], wanted: [], last: null, masses: [],
  }));
  const rows: readonly ICubicEvidence[] = checked.ranges!;
  const time: number = staging.staging.tolerance.time;
  const questions = (ctx: IMeasureContext) => coordinateLimits(ctx, 1)
    .filter(({ field, limit }) => field !== "range" || limit.value < 0)
    .map(({ ask }) => ask(interval)[0]!);
  const fresh = questions(context).map(({ source, question, resolution }) =>
    spanMeasure(source, interval, "right", question, resolution, time, true));
  assert.equal(fresh.length, 6);
  for (const one of fresh) assert.equal(one.length, 2);
  const exercise = (change: (row: ICubicEvidence) => ICubicEvidence, misses: number): void => {
    let hits: number = 0;
    let asked: number = 0;
    let differences: number = 0;
    const ranges = prepareRanges(rows.map((row) => ({
      ...change(row),
      get raw(): ICubicEvidence["raw"] { ++hits; return row.raw; },
    })));
    const known = questions({ ...context, ranges });
    // Exclude the walk in boundOrders. One raw range or one hit per enclosure.
    for (const count of [1, 2]) {
      hits = 0;
      asked = 0;
      differences = 0;
      for (let pass = 0; pass < count; ++pass) {
        const actual = known.map(({ source, question, resolution }) =>
          spanMeasure({
            ...source,
            enclose: (...args) => { ++asked; return source.enclose(...args); },
            less: (...args) => { ++differences; return source.less!(...args); },
          }, interval, "right", question, resolution, time, true));
        assert.deepEqual(actual, fresh);
      }
      assert.equal(asked, 12 * count);
      assert.equal(asked - hits, misses * count);
      assert.equal(differences, 20 * count);

      // Count reads on the cubic supplied to the enclosure itself. Each endpoint
      // needs its leading coefficient once. A raw evaluation needs it once more.
      let evaluations = 0;
      for (let pass = 0; pass < count; ++pass) {
        for (const row of rows) {
          const { body, coordinate, order, unit, start, seconds } = row;
          const end = start + seconds;
          const curve = Float64Array.from(row.coefficients);
          let reads = 0;
          const observed = new Proxy(curve, {
            get(target, key) {
              if (key === "3") ++reads;
              return Reflect.get(target, key, target);
            },
          });
          const freshPiece = sourceCubics(unit, [], order, () => curve, () => 0);
          const measured = sourceCubics(unit, [], order, () => observed, () => 0,
            (_, from, length) => readCubicEvidence(ranges, body, coordinate, order, unit, curve, from, length));
          assert.deepEqual(measured.enclose(start, end, null), freshPiece.enclose(start, end, null));
          assert.ok(reads === 2 || reads === 3);
          evaluations += reads - 2;
        }
      }
      assert.equal(evaluations, misses * count);
    }
  };
  exercise((row) => row, 0);
  const first = rows.find(({ start, coordinate, order }) => start === 0 && coordinate === 0 && order === 2)!;
  assert.ok(Object.is(first.coefficients[0], 0));
  // Differentiating would erase the altered constant and falsely match.
  exercise((row) => row !== first ? row : {
    ...row, coefficients: row.coefficients.map((value, slot) => slot === 0 ? -0 : value),
  }, 1);
  exercise((row) => row !== first ? row : { ...row, seconds: 0.5 }, 1);
  exercise((row) => row !== first ? row : {
    ...row, coefficients: Float64Array.of(...row.coefficients, 0),
  }, 1);
  exercise((row) => ({ ...row, unit: "deg" }), 12);
  let hits: number = 0;
  const ranges = prepareRanges(rows.map((row) => ({
    ...row,
    get raw(): ICubicEvidence["raw"] { ++hits; return row.raw; },
  })));
  const use = { body: 1, coordinates: Int32Array.of(0), shares: null };
  const source = sourceMeasure({ ...context, ranges }, { type: "coordinate", use }, interval, null, 1)!;
  const value = source.enclose(0, 1, null);
  assert.equal(value.type, "range");
  assert.deepEqual([value.first, value.last, value.least, value.most], [0, -0.125, -0.125, 0]);
  assert.equal(hits, 1);
  const absent = { ...motion, bodies: motion.bodies.map((body, index) =>
    index === 1 ? { ...body, exists: [{ start: 1, end: 2 }] } : body) };
  const partial = sourceMeasure({ ...context, ranges, motion: absent }, { type: "coordinate", use }, interval, null, 1)!;
  assert.equal(partial.enclose(0, 1, null).type, "open");
  assert.equal(partial.read(1, "left").type, "open");
  assert.equal(partial.read(1, "right").type, "range");
  assert.equal(hits, 1);
  assert.equal(partial.enclose(1, 2, null).type, "range");
  assert.equal(hits, 2);
  const isolated = { ...motion, bodies: motion.bodies.map((body, index) =>
    index === 1 ? { ...body, exists: [{ start: 0, end: 0 }, { start: 1, end: 2 }] } : body) };
  const point = sourceCoordinate(isolated, use, interval, 0, "m", ranges);
  assert.equal(point.read(0, "right").type, "range");
  assert.equal(point.read(0, "left").type, "open");
  assert.equal(point.enclose(0, 1, null).type, "open");
  assert.equal(hits, 2);
});

test("bounds and crossings reuse the same played restart and discard it at the next cut", (): void => {
  const { motion } = playSquat();
  const use = { body: 1, coordinates: Int32Array.of(0), shares: null };
  const index = motion.bodies[1]!.coordinates[0]!;
  let restarts: number = 0;
  const curves = motion.curves.map((curve, i) => i !== index ? curve : {
    ...curve,
    get coefficients(): Float64Array { ++restarts; return curve.coefficients; },
  });
  const source = sourceCoordinate({ ...motion, curves }, use, motion.interval, 0, "m");
  const zero = new Float64Array(4);
  const floor = Float64Array.of(-0.125, 0, 0, 0);
  assert.equal(restarts, 0);
  for (const [start, total] of [[0, 1], [1, 2], [0, 3]] as const) {
    const end: number = start + 1;
    const value = source.enclose(start, end, null);
    assert.equal(value.type, "range");
    assert.deepEqual([value.least, value.most], [-0.125, 0]);
    assert.deepEqual(source.less!(start, end, zero), [-0.125, 0]);
    assert.deepEqual(source.less!(start, end, floor), [0, 0.125]);
    assert.ok(source.passes!(start, end, floor, 0));
    assert.equal(source.localValue!(start, 0.5), -0.0625);
    assert.equal(source.read(start, "right").type, "range");
    assert.equal(source.read(end, "left").type, "range");
    assert.equal(restarts, total);
  }
  for (const count of [16, 32]) {
    const before: number = restarts;
    for (let i = 0; i < count; ++i) {
      const start = (i + 1) % 2;
      const end = start + 1;
      assert.equal(source.enclose(start, end, null).type, "range");
      assert.deepEqual(source.less!(start, end, zero), [-0.125, 0]);
      assert.deepEqual(source.less!(start, end, floor), [0, 0.125]);
      assert.ok(source.passes!(start, end, floor, 0));
      assert.equal(source.localValue!(start, 0.5), -0.0625);
    }
    assert.equal(restarts - before, count);
  }
});

test("only the restarted piece of a single coordinate can answer a clipped rate", (): void => {
  const context: IMeasureContext = createContext(playSquat(), null);
  const { staging, schedule, pieces } = context;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const interval = { start: 0.5, end: 1 };
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    staging, schedule, pieces, reads, clearances: [], wanted: [], last: null, masses: [], interval,
  }));
  const rows = checked.ranges!;
  const rate = rows.find(({ coordinate, order }) => coordinate === 0 && order === 1)!;
  assert.deepEqual([rate.start, rate.seconds], [0.5, 0.5]);
  assert.deepEqual([...rate.coefficients], [-0.0625, -0.1875, 0, 0.25]);
  const hits: ICubicEvidence[] = [];
  const ranges = prepareRanges(rows.map((row) => ({
    ...row,
    get raw(): ICubicEvidence["raw"] { hits.push(row); return row.raw; },
  })));
  const use = { body: 1, coordinates: Int32Array.of(0), shares: null };
  const single = { type: "coordinate", use } as const;
  const reader = { type: "rate", of: single } as const;
  const source = sourceMeasure({ ...context, ranges }, reader, interval, null, 1)!;
  const fresh = sourceMeasure(context, reader, interval, null, 1)!;
  for (const [start, end] of [[0.5, 0.75], [0.75, 1], [0.5, 0.5], [0.5, 1]] as const)
    assert.deepEqual(source.enclose(start, end, null), fresh.enclose(start, end, null));
  assert.deepEqual(hits, [rate]);
  for (const coordinates of [Int32Array.of(0), Int32Array.of(0, 1), Int32Array.of(1, 0)]) {
    const shares: Float64Array = Float64Array.from(coordinates, () => 1 / coordinates.length);
    const of = { ...single, use: { ...use, coordinates, shares } };
    const shared = sourceMeasure({ ...context, ranges }, { ...reader, of }, interval, null, 1)!;
    const value = shared.enclose(0.5, 1, null);
    assert.equal(value.type, "range");
    assert.equal(value.first, -0.1875 * coordinates.length);
    assert.equal(value.last, 0);
  }
  assert.deepEqual(hits, [rate]);
  assert.deepEqual(source.enclose(0.5, 1, null), fresh.enclose(0.5, 1, null));
  assert.deepEqual(hits, [rate, rate]);
});

test("range evidence coverage uses the sign after summing the played coordinate", (): void => {
  const context: IMeasureContext = createContext(playSquat(), null);
  const { staging, schedule, pieces, motion } = context;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    staging, schedule, pieces, reads, clearances: [], wanted: [], last: null, masses: [], interval: motion.interval,
  }));
  const entry: ICubicEvidence = checked.ranges!.find(({ start, order, coordinate }) =>
    start === 0 && order === 0 && coordinate === 0)!;
  const use = { body: 1, coordinates: Int32Array.of(0), shares: null };
  const still = {
    ...motion,
    bodies: motion.bodies.map((body, index) => index !== use.body ? body : {
      ...body,
      coordinates: body.coordinates.map((number, slot) => slot === 0 ? -1 : number),
      still: body.still.map((value, slot) => slot === 0 ? -0 : value),
    }),
  };
  assert.ok(Object.is(still.bodies[1]!.still[0], -0));
  const fresh = sourceCoordinate(still, use, motion.interval, 0, entry.unit).enclose(0, 1, null);
  assert.equal(fresh.type, "range");
  assert.ok(Object.is(fresh.first, 0));
  for (const zero of [-0, 0, -0]) {
    let hits: number = 0;
    const coefficients: Float64Array = Float64Array.of(zero, 0, 0, 0);
    const raw = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 0, 0, 1);
    const ranges = prepareRanges([{
      ...entry,
      coefficients,
      get raw(): ICubicEvidence["raw"] {
        ++hits;
        return raw;
      },
    }]);
    const read = sourceCoordinate(still, use, motion.interval, 0, entry.unit, ranges);
    assert.deepEqual(read.enclose(0, 1, null), fresh);
    assert.equal(hits, Object.is(zero, -0) ? 0 : 1);
    read.read(0, "right");
    assert.equal(hits, Object.is(zero, -0) ? 0 : 1);
  }
});

test("a derivative rounded down to the limit still needs the report's allowance", (): void => {
  const third: number = 0.3;
  // The stored 0.3 is a little larger than one third of its rounded triple.
  assert.ok(3 * third - 2 * third < third);
  const rig = drawChain("shaft", [{ length: 1, freedom: { speed: 3 * third, acceleration: 6 * third } }]);
  for (const sign of [-1, 1]) {
    const context = createContext(playStated({
      end: 1, statements: [],
      bodies: [{ id: "shaft", fixed: true, rig, values: { "joint-1.turn": [0, 0, 0, sign * third] } }],
    }), null);
    const { staging, schedule, pieces, motion } = context;
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
      staging, schedule, pieces, reads, clearances: [], wanted: [], last: null, masses: [], interval: motion.interval,
    }));
    for (const input of [context, { ...context, ranges: prepareRanges(checked.ranges!) }]) {
      const rates = coordinateLimits(input, 0).filter(({ field }) => field === "speed" || field === "acceleration");
      assert.deepEqual(rates.map(({ kept }) => kept), [false, false]);
      for (const rate of rates) {
        const { source, question, resolution } = rate.ask(motion.interval)[0]!;
        const spans = spanMeasure(source, motion.interval, "right", question, resolution, staging.staging.tolerance.time, true);
        assert.deepEqual(spans.map(({ keeps }) => keeps), [true]);
      }
    }
  }
});

test("range evidence coverage gives a point only the allowance of strictly overlapping phases", (): void => {
  const rig = drawChain("arm", [{ length: 1, freedom: { speed: 100 } }]);
  const context: IMeasureContext = createContext(playStated({
    end: 10, instants: { change: 1 },
    statements: [{
      type: "relation", id: "held", meet: "frames", a: TRIAL_WORLD, b: onBody("stand"),
      during: spanOf(atMoment("start"), atMoment("change")),
    }],
    bodies: [
      { id: "arm", fixed: true, rig, values: { "joint-1.turn": [0, 100.005] } },
      { id: "stand", rig },
    ],
  }), null);
  const { staging, schedule, pieces, motion } = context;
  assert.deepEqual(schedule.phases.map(({ interval }) => interval), [{ start: 0, end: 1 }, { start: 1, end: 10 }]);
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const props = {
    staging, schedule, pieces, reads, clearances: [], wanted: [], last: null, masses: [], interval: motion.interval,
  };
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check(props));
  const covered = { ...context, ranges: prepareRanges(checked.ranges!) };
  const ask = (ctx: IMeasureContext) => coordinateLimits(ctx, 0).find(({ field }) => field === "speed")!.ask;
  const read = (query: ReturnType<typeof ask>, start: number, end: number) => {
    const interval = { start, end };
    const { source, question, resolution } = query(interval)[0]!;
    return spanMeasure(source, interval, "right", question, resolution, staging.staging.tolerance.time, true);
  };
  // A speed report reads the partition once, then locates each question
  // without rescanning unrelated phases. Reverse order defeats a forward cursor.
  for (const count of [16, 32]) {
    let visits = 0;
    const phases = Array.from({ length: count }, (_, i) => {
      const interval = { start: 10 * i / count, end: 10 * (i + 1) / count };
      return { ...schedule.phases[0]!, get interval() { ++visits; return interval; } };
    });
    const query = ask({ ...covered, schedule: { ...schedule, phases } });
    assert.equal(visits, count);
    visits = 0;
    for (let i = count - 1; i >= 0; --i) {
      const start = 10 * i / count;
      const middle = 10 * (i + 0.5) / count;
      assert.deepEqual(read(query, start, start).map((one) => one.keeps), [false]);
      assert.deepEqual(read(query, middle, middle).map((one) => one.keeps), [true]);
    }
    assert.ok(visits <= 2 * count * (Math.log2(count) + 4), String(visits));
    visits = 0;
    const exact = ask({
      ...context, schedule: { ...schedule, phases },
      staging: { ...staging, staging: {
        ...staging.staging, tolerance: { ...staging.staging.tolerance, time: 0 },
      } },
    });
    visits = 0;
    assert.deepEqual(read(exact, 0.25, 0.25).map((one) => one.keeps), [false]);
    assert.equal(visits, 0);
  }
  const queries = [[0, 1, true], [1, 1, false], [2, 2, true], [0, 0, false]] as const;
  for (const order of [queries, [...queries].reverse()]) {
    const query = ask(covered);
    for (const [start, end, kept] of order) {
      const spans = read(query, start, end);
      assert.deepEqual(spans, read(ask(context), start, end));
      assert.deepEqual(spans.map((one) => one.keeps), [kept]);
    }
  }
});

test("range evidence coverage rejudges changed limits, narrower requests and undo", (): void => {
  const context: IMeasureContext = createContext(playSquat(), null);
  const { staging, schedule, pieces, motion } = context;
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    staging, schedule, pieces, reads, clearances: [], wanted: [], last: null, masses: [], interval: motion.interval,
  }));
  const tolerance = staging.staging.tolerance;
  for (const distance of [tolerance.distance, tolerance.distance / 4, tolerance.distance]) {
    const edited = {
      ...staging,
      staging: { ...staging.staging, tolerance: { ...tolerance, distance } },
      bodies: staging.bodies.map((body, index) => index !== 1 ? body : {
        ...body, rig: {
          ...body.rig,
          coordinates: body.rig.coordinates.map((one, slot) =>
            slot === 0 ? { ...one, least: -0.125 + tolerance.distance / 2 } : one),
        },
      }),
    };
    const props: AutoMovieKinematicsStagingReporting.IProps = {
      staging: edited, schedule, motion, laid: null, masses: [], held: [], rounds: [], assumed: [], untested: [],
    };
    const fresh = AutoMovieKinematicsStagingReporting.report(props);
    const repeated = AutoMovieKinematicsStagingReporting.report({ ...props, ranges: checked.ranges });
    assert.deepEqual(repeated, fresh);
    const failures = acceptStaged(repeated).limits.filter(({ limit }) => limit.field === "range");
    assert.equal(failures.length > 0, distance < tolerance.distance);
    const first = coordinateLimits({ ...context, staging: edited, ranges: prepareRanges(checked.ranges!) }, 1)[0]!;
    assert.equal(first.kept, false);
    const early = { start: 0, end: 0.25 };
    const { source, question, resolution } = first.ask(early)[0]!;
    const read = spanMeasure(source, early, "right", question, resolution, tolerance.time, true);
    assert.deepEqual(read.map(({ keeps }) => keeps), [true]);
  }
  const curve: number = motion.bodies[1]!.coordinates[0]!;
  const changed = {
    ...motion, curves: motion.curves.map((one, index) => index !== curve ? one : {
      ...one, coefficients: one.coefficients.map((value, slot) => slot % 4 === 0 ? value - 1 : value),
    }),
  };
  for (const played of [motion, changed, motion]) {
    const props: AutoMovieKinematicsStagingReporting.IProps = {
      staging, schedule, motion: played, laid: motion, masses: [], held: [], rounds: [], assumed: [], untested: [],
    };
    const reused: Set<ICubicEvidence> = new Set();
    const ranges: readonly ICubicEvidence[] = checked.ranges!.map((row) => ({
      ...row,
      get raw(): ICubicEvidence["raw"] {
        reused.add(row);
        return row.raw;
      },
    }));
    const fresh = AutoMovieKinematicsStagingReporting.report(props);
    const fromEarlier = AutoMovieKinematicsStagingReporting.report({ ...props, ranges });
    assert.deepEqual(fromEarlier, fresh);
    assert.equal(acceptStaged(fromEarlier).limits.some(({ limit }) => limit.field === "range"), played === changed);
    assert.deepEqual(reused, new Set(checked.ranges!.filter(({ coordinate }) => played === motion || coordinate !== 0)));
  }
});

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
    const point = { ...next, checked: fresh };
    for (const history of [{ last: point }, { beside: [point] }])
      assert.deepEqual(acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...props, ...history })), checked);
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
