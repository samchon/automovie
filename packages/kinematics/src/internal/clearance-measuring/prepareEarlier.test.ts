import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { standCurve } from "../curve-writing/standCurve";
import { viewPieces } from "../motion-measuring/viewPieces";
import { preparePairRecall } from "../staging-reporting/preparePairRecall";
import { reportPairs } from "../staging-reporting/reportPairs";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { measureClearances } from "./measureClearances";
import { openContext } from "./openContext";
import { prepareBodySpans } from "./prepareBodySpans";
import { prepareEarlier } from "./prepareEarlier";
import { prepareMovementGround } from "./prepareMovementGround";
import { preparePairTable } from "./preparePairTable";

/** Half of the time in which something goes aside and back, seconds. */
const HALF: number = 0.1;
const BOX: IAutoMovieRig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });

/** One number that goes on evenly and leaves its way by an amount for a short time from a second on. */
function strays(from: number, rate: number, aside: number, second: number, end: number): readonly (readonly number[])[] {
  const [square, cube]: readonly number[] = [3 * aside / (HALF * HALF), -2 * aside / (HALF * HALF * HALF)];
  return [0, second, second + HALF, second + 2 * HALF].map((time, index) =>
    [from + rate * time + (index === 2 ? aside : 0), rate, index === 1 ? square! : index === 2 ? -square! : 0, index === 1 ? cube! : index === 2 ? -cube! : 0])
    .concat(end > 10 ? [[from + rate * 10, 0, 0, 0]] : []);
}

/** Knots of such a number. Behind the tenth second it stands. */
const knotsOf = (second: number, end: number): Float64Array =>
  Float64Array.from([0, second, second + HALF, second + 2 * HALF, ...new Set([10, end])]);

/** A box that passes a post at 0.35 m from middle to middle and goes nearer to it for a fifth of a second. */
function pass(aside: number, second: number, end: number = 10): AutoMovieKinematicsClearanceMeasuring.IMovement {
  const { staging, schedule, motion } = playStated({
    end, clearance: { margin: 0.1 }, statements: [],
    bodies: [{ id: "post", rig: BOX, fixed: true }, { id: "runner", rig: BOX, place: [-0.82, 0, 0.35] }],
  });
  const [x, z] = [strays(-0.82, 0.2, 0, second, end), strays(0.35, 0, aside, second, end)];
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: knotsOf(second, end),
    coefficients: Float64Array.from(x.flatMap((own, index) => [...own, 0, 0, 0, 0, ...z[index]!])),
  };
  return {
    staging, schedule, pieces: viewPieces(staging, motion).map((one) => (one.body === 1 ? { ...one, place } : one)),
    prepared: acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
  };
}

const wholeOf = ({ schedule }: AutoMovieKinematicsClearanceMeasuring.IMovement): readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] =>
  [{ body: 1, interval: { start: schedule.seconds[0]!, end: schedule.seconds[1]! } }];

/** The times over which pairs are still asked behind an earlier look. */
function askBehind(movement: AutoMovieKinematicsClearanceMeasuring.IMovement, last: AutoMovieKinematicsClearanceMeasuring.ILast | null): readonly IAutoMovieMotionInterval[] {
  const { during, times } = preparePairTable(openContext(movement), movement.prepared.rules);
  const earlier = prepareEarlier({ ...movement, last });
  return times.flatMap((time) => {
    const { units, lawOf } = during(time);
    return units.flatMap((a, index) => units.slice(index + 1).flatMap((b) => {
      const law = lawOf(a, b);
      if (law === null || typeof law === "string") return [];
      const known = earlier(a, b, law, time);
      return known === null ? [time] : "whole" in known ? [] : [known.changed];
    }));
  });
}

/** Measure a movement, also behind another one, and tell over which times pairs were asked. */
function measure(movement: AutoMovieKinematicsClearanceMeasuring.IMovement, before: AutoMovieKinematicsClearanceMeasuring.IMovement | null = null): {
  readonly asked: readonly IAutoMovieMotionInterval[];
  readonly found: AutoMovieKinematicsClearanceMeasuring.IMeasurements;
} {
  const last: AutoMovieKinematicsClearanceMeasuring.ILast | null = before && {
    schedule: before.schedule, pieces: before.pieces, moving: wholeOf(before), later: [], measured: measure(before).found,
  };
  return {
    asked: askBehind(movement, last),
    found: acceptStaged(measureClearances({ ...movement, moving: wholeOf(movement), later: [], last })),
  };
}

const isNear = (a: number, b: number, error: number): void => assert.ok(Math.abs(a - b) <= error, `${a} is not ${b}`);

describe("What is known of a pair from an earlier look", (): void => {
  test("a corrected approach can breach either end of a previously clear pair", (): void => {
    const { staging, schedule, motion } = playStated({
      end: 1,
      bodies: [{ id: "post", rig: BOX, fixed: true }, { id: "runner", rig: BOX, place: [0.4, 0, 0] }],
      statements: [{
        type: "meeting", id: "apart",
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        a: { bodies: ["post"] }, b: { bodies: ["runner"] }, law: { type: "clear", margin: 0.1 },
      }],
    });
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const moving = [{ body: 1, interval: motion.interval }];
    const base = viewPieces(staging, motion);
    let last: AutoMovieKinematicsClearanceMeasuring.ILast | null = null;
    for (const at of [null, 1, null, 0, null]) {
      const pieces = base.map((piece) => {
        if (piece.body !== 1 || at === null) return piece;
        const place = standCurve("place", [at === 0 ? 0.25 : 0.4, 0, 0], motion.interval);
        place.coefficients[1] = at === 0 ? 0.15 : -0.15;
        return { ...piece, place };
      });
      const request = { staging, schedule, pieces, prepared, moving, later: [] };
      const measured: AutoMovieKinematicsClearanceMeasuring.IMeasurements = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...request, last }));
      const cold = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...request, last: null }));
      const answers = measured.map(({ clearance }) => clearance);
      assert.deepEqual(answers, cold.map(({ clearance }) => clearance));
      assert.deepEqual(answers.map(({ answer }) => answer), [at === null ? "clear" : "below"]);
      if (at !== null) {
        assert.equal(answers[0]!.worst, at);
        isNear(answers[0]!.least!, 0.05, 1e-9);
      }
      last = { ...request, measured };
    }
  });

  test("a clear solid cannot cover omitted time, another solid or another resolution", (): void => {
    const movement: AutoMovieKinematicsClearanceMeasuring.IMovement = pass(0, 4);
    const moving: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] = wholeOf(movement);
    const found: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[] = measure(movement).found;
    const last: AutoMovieKinematicsClearanceMeasuring.ILast = {
      schedule: movement.schedule, pieces: movement.pieces, moving, later: [], measured: found,
    };
    const first: AutoMovieKinematicsClearanceMeasuring.IMeasured = found[0]!;
    assert.equal(first.clearance.answer, "clear");
    const whole = { start: 0, end: 10 };
    assert.deepEqual(askBehind(movement, last), []);
    const early = [{ body: 1, interval: { start: 0, end: 4 } }];
    const partial = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...movement, moving: early, later: [], last: null }));
    assert.deepEqual(partial.map(({ clearance }) => clearance.interval), [early[0]!.interval]);
    assert.deepEqual(askBehind(movement, { ...last, moving: early, measured: partial }), [{ start: 4, end: 10 }]);
    const proof: AutoMovieKinematicsClearanceMeasuring.IPairProof = first.proof!;
    for (const other of [
      { ...proof, a: [] },
      { ...proof, b: [1] },
      { ...proof, type: "inside" as const },
      { ...proof, slack: proof.slack / 2 },
      { ...proof, resolution: proof.resolution / 2 },
      { ...proof, domain: early[0]!.interval },
      { ...proof, count: 2 },
      { ...proof, index: 1 },
    ]) {
      const prior: AutoMovieKinematicsClearanceMeasuring.ILast = { ...last, measured: [{ ...first, proof: other }] };
      assert.deepEqual(askBehind(movement, prior), [whole]);
      const replay = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...movement, moving, later: [], last: prior }));
      assert.deepEqual(replay, found);
    }
    assert.deepEqual(askBehind(movement, last), []);
  });

  test("a cut needs one covering span and no partial deferral even in reverse order", (): void => {
    const spans = [
      { body: 1, interval: { start: 2, end: 4 } },
      { body: 2, interval: { start: 2, end: 2 } },
      { body: 3, interval: { start: -2, end: 6 } },
      { body: 1, interval: { start: 0, end: 2 } },
      { body: 4, interval: { start: 1, end: 3 } },
    ];
    const moving = prepareBodySpans(spans);
    const deferred = prepareBodySpans(spans, "overlap");
    for (const [start, end] of [[1, 3], [2, 2], [2, 4], [0, 2], [-1, 5], [1, 3]] as const) {
      const time = { start, end };
      const cover = spans.filter(({ interval }) => interval.start <= start && end <= interval.end);
      const overlap = spans.filter(({ interval }) => interval.start < end && start < interval.end);
      assert.deepEqual(moving(time), new Set(cover.map(({ body }) => body)));
      assert.deepEqual(deferred(time), new Set(overlap.map(({ body }) => body)));
      assert.equal(moving({ ...time }), moving(time));
      assert.equal(deferred({ ...time }), deferred(time));
    }
  });

  test("earlier cuts of one pair seek only the overlapping measurement", (): void => {
    const movement = pass(0, 4);
    const table = preparePairTable(openContext(movement), movement.prepared.rules);
    const { units, lawOf } = table.during({ start: 0, end: 10 });
    const a = units[0]!;
    const b = units[1]!;
    const law = lawOf(a, b);
    assert.ok(law !== null && typeof law !== "string");
    for (const count of [32, 64]) {
      const moving = Array.from({ length: count }, (_, i) => ({
        body: 1, interval: { start: i * 10 / count, end: (i + 1) * 10 / count },
      }));
      // Point deferrals at the cuts touch both neighbours and cover neither.
      // Count the actual span endpoints separately for measurement and recall.
      const visits = [0, 0];
      const observe = (index: number) => moving.map(({ body, interval }) => ({
        body: index === 0 ? body : 0,
        interval: {
          get start() { ++visits[index]!; return interval.start; },
          get end() { ++visits[index]!; return index === 0 ? interval.end : interval.start; },
        },
      }));
      const active = observe(0);
      const later = observe(1);
      const cold = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...movement, moving: active, later, last: null }));
      for (const n of visits) assert.ok(n >= 2 * count && n <= 9 * count, String(n));
      visits.fill(0);
      assert.equal(cold.length, 1);
      assert.equal(cold[0]!.clearance.answer, "clear");
      const parts = cold[0]!.parts!;
      assert.equal(parts.length, count);
      let reads = 0;
      let starts = 0;
      let ends = 0;
      const searches = new Map<AutoMovieKinematicsClearanceMeasuring.IPairProof, AutoMovieKinematicsClearanceMeasuring.ISearchEntry>();
      const rows = parts.map((part) => {
        const prior = part.proof!;
        const proof = {
          ...prior,
          domain: {
            get start() { ++starts; return prior.domain.start; },
            get end() { ++ends; return prior.domain.end; },
          },
        };
        const entry = cold.searches?.get(prior);
        if (entry) searches.set(proof, entry);
        return { ...part, proof, get clearance() { ++reads; return part.clearance; } };
      });
      const earlier = prepareEarlier({
        ...movement, last: { ...movement, moving: active, later, measured: Object.assign(rows, { searches }) },
      });
      assert.equal(reads, count);
      assert.ok(starts <= 3 * count && ends <= 3 * count);
      starts = 0;
      ends = 0;
      for (let i = count - 1; i >= 0; --i) {
        const found = earlier(a, b, law, moving[i]!.interval);
        assert.ok(found && "whole" in found);
        assert.deepEqual(found.whole, [parts[i]!.clearance]);
      }
      for (const n of visits) assert.ok(n >= 2 * count && n <= 7 * count, String(n));
      assert.equal(reads, 3 * count);
      assert.ok(starts <= 4 * count, String(starts));
      assert.ok(ends <= count * (Math.log2(count) + 3), String(ends));
      assert.equal(earlier(a, b, { ...law, gap: law.gap + 1 }, moving[0]!.interval), null);
      assert.equal(reads, 3 * count + 1);
    }
  });

  test("adjacent searches cover both sides of a cut and separated ones leave the middle to measure", (): void => {
    const before: AutoMovieKinematicsClearanceMeasuring.IMovement = pass(0, 4);
    const changed: AutoMovieKinematicsClearanceMeasuring.IMovement = pass(-0.1, 4);
    const whole = wholeOf(before);
    const context = openContext(before);
    const found = reportPairs(context, false, []);
    const cold = measure(changed).found;
    assert.deepEqual(found, []);
    assert.deepEqual(cold.map(({ clearance }) => clearance.answer), ["below"]);
    for (const resume of [4, 6, 4]) {
      const moving = [
        { body: 1, interval: { start: 0, end: 4 } },
        { body: 1, interval: { start: resume, end: 10 } },
      ];
      const measured = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...before, moving, later: [], last: null }));
      const last = { schedule: before.schedule, pieces: before.pieces, moving, later: [], measured };
      assert.deepEqual(askBehind(before, last), resume === 4 ? [] : [{ start: 4, end: 6 }]);
      assert.deepEqual(reportPairs(context, false, measured), found);
      const asked = askBehind(changed, last);
      assert.equal(asked.length, 1);
      assert.equal(asked[0]!.start, 4);
      isNear(asked[0]!.end, resume === 4 ? 4.2 : 6, 1e-12);
      const next = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...changed, moving: whole, later: [], last }));
      assert.deepEqual(next.map(({ clearance }) => clearance.answer), ["below"]);
      isNear(next[0]!.clearance.worst!, cold[0]!.clearance.worst!, 0.001);
      isNear(next[0]!.clearance.least!, cold[0]!.clearance.least!, 0.001);
      assert.deepEqual(reportPairs(openContext(changed), false, next), reportPairs(openContext(changed), false, []));
    }
  });

  test("a common translation keeps a local sphere breach through measurement and reporting", (): void => {
    const ball = (x: number): IAutoMovieRig => ({
      ...BOX, links: [{
        ...BOX.links[0]!,
        solids: [{
          kind: "sphere", id: "ball", material: "surface", radius: 0.5,
          transform: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } },
        }],
      }],
    });
    // Both links travel together. Rounding each centre in world axes
    // before subtracting would change the 0.5 m separation into 2 m.
    for (const offsets of [[0.75, 1.25], [1.25, 0.75]]) {
      const { staging, schedule, motion } = playStated({
        end: 1, clearance: { margin: 0.1 }, statements: [],
        bodies: offsets.map((offset, index) => ({
          id: "ball" + index, rig: ball(offset), place: [0, [0, 0.125], 0],
        })),
      });
      const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
      const initial = viewPieces(staging, motion);
      let last: AutoMovieKinematicsClearanceMeasuring.ILast | null = null;
      for (const x of [0, 2 ** 53, 2 ** 53, 0]) {
        const pieces = initial.map((one) => ({
          ...one,
          place: {
            ...one.place!,
            coefficients: one.place!.coefficients.map((v, slot) => slot === 0 ? x : v),
          },
        }));
        const input = {
          staging, schedule, pieces, moving: [{ body: 1, interval: motion.interval }], later: [], prepared,
        };
        const measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[] = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: null }));
        assert.deepEqual(measured.map(({ clearance: { answer, least } }) => [answer, least]), [["below", -0.5]]);
        assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last })), measured);
        const context = openContext(input);
        const report = reportPairs(context, false, []);
        assert.deepEqual(report.map(({ least }) => least), [{ value: -0.5, unit: "m" }]);
        assert.deepEqual(reportPairs(context, false, measured), report);
        if (last) assert.deepEqual(reportPairs(context, false, last.measured), report);
        last = { ...input, measured };
      }
    }
  });

  test("a meeting stops at its cut when the next clearance span has no interior clock", (): void => {
    for (const before of [true, false]) {
      const interval = before
        ? { start: 1 - Number.EPSILON / 2, end: 1 }
        : { start: 1, end: 1 + Number.EPSILON };
      // Both midpoints round to the meeting boundary. A 5 cm gap keeps
      // the meeting's 1 cm margin, but breaks the ordinary 10 cm margin.
      const { staging, schedule, motion } = playStated({
        end: 2, instants: { half: 1 }, clearance: { margin: 0.1 },
        bodies: [0, 0.25].map((x, index) => ({
          id: "box" + index, rig: BOX, place: [x, [0, 0.125], 0],
        })),
        statements: [{
          type: "meeting", id: "closer",
          during: {
            type: "interval",
            from: { type: "instant", id: before ? "half" : "start" },
            to: before ? null : { type: "instant", id: "half" },
          },
          a: { bodies: ["box0"] }, b: { bodies: ["box1"] },
          law: { type: "clear", margin: 0.01 },
        }],
      });
      const input = {
        staging, schedule, pieces: viewPieces(staging, motion),
        prepared: acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
        moving: [{ body: 1, interval }], later: [],
      };
      const original = openContext(input);
      const context = { ...original, motion: { ...original.motion, interval } };
      const table = preparePairTable(context, input.prepared.rules);
      const point = table.during({ start: 1, end: 1 });
      const span = table.during(interval);
      const gap = (stage: typeof point): number => {
        const law = stage.lawOf(stage.units[0]!, stage.units[1]!);
        assert.ok(law && typeof law !== "string");
        return law.gap;
      };
      assert.equal(gap(point), 0.01);
      assert.equal(gap(span), 0.1);
      const measured = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: null }));
      assert.deepEqual(measured.map(({ clearance: { answer, gap, statement } }) =>
        [answer, gap, statement]), [["below", 0.1, -1]]);
      const report = reportPairs(context, false, []);
      assert.deepEqual(report.map(({ meeting, answer }) =>
        [meeting, answer.outcome.type]), [[null, "nearest"]]);
      assert.deepEqual(reportPairs(context, false, measured), report);
      assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: { ...input, measured } })), measured);
    }
  });

  test.each([8, 16])("measuring %i cuts reads each distinct rig's solid list just once", (count) => {
    const { staging, schedule, motion } = playStated({
      end: 1, clearance: { margin: 0.1 }, statements: [],
      bodies: [{ id: "post", rig: BOX, fixed: true }, { id: "runner", rig: BOX, place: [[1, 1], 0, 0] }],
    });
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const pieces = viewPieces(staging, motion);
    const moving = Array.from({ length: count }, (_, i) => ({
      body: 1, interval: { start: i / count, end: (i + 1) / count },
    }));
    const base = prepareMovementGround({ staging, schedule, prepared });
    const context = base.open(pieces);
    const { rig } = context.motion.bodies[0]!;
    let reads = 0;
    const shared = {
      ...rig, rig: {
        ...rig.rig, links: rig.rig.links.map((link) => ({
          ...link, get solids() { ++reads; return link.solids; },
        })),
      },
    };
    const bodies = context.motion.bodies.map((body) => ({ ...body, rig: shared }));
    const measured = { ...context, motion: { ...context.motion, bodies } };
    const ground = { ...base, open: () => measured };
    const input = { staging, schedule, prepared, pieces, moving, later: [], last: null };
    const cold = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure(input));
    reads = 0;
    const result = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, ground }));
    assert.deepEqual(result.map(({ clearance }) => clearance), cold.map(({ clearance }) => clearance));
    assert.deepEqual(result.map(({ clearance }) => clearance.answer), ["clear"]);
    assert.equal(reads, 1);
  });

  test("a shared pose budget follows the whole group, a companion break and undo", (): void => {
    const { staging, schedule, motion } = playStated({
      end: 1, clearance: { margin: 0.1 }, statements: [],
      bodies: [0, 0.09, 0.18].map((x, index) => ({
        id: "box" + index, rig: BOX, place: [[x, 0.01], 0, 0],
      })),
    });
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const pieces = viewPieces(staging, motion);
    const moving = pieces.map(({ body, interval }) => ({ body, interval }));
    const base = prepareMovementGround({ staging, schedule, prepared });
    base.open(pieces);
    const calls: number[][] = [];
    const ground: ReturnType<typeof prepareMovementGround> = {
      ...base, pairs: {
        ...base.pairs, shapes: {
          ...base.pairs.shapes,
          proveOver: (bodies) => {
            const prove = base.pairs.shapes.proveOver(bodies);
            return (request) => {
              const { from, to } = request.domain[0]!;
              calls.push([request.pairs.length, from, to, request.most]);
              return prove(request);
            };
          },
        },
      },
    };
    const props = { staging, schedule, prepared, pieces, moving, later: [], ground };
    const jump = {
      ...props,
      pieces: pieces.map((one) => one.body !== 2 ? one : {
        ...one,
        place: {
          kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 0.5, 1),
          coefficients: Float64Array.of(
            0.18, 0.01, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0.21, 0.01, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          ),
        },
      }),
    };
    const few = { ...props, moving: moving.slice(0, 1) };
    // The middle body leaves the broad phase. The remaining pair uses
    // slots 0 and 1 even though its staging bodies are 0 and 2.
    const far = { ...props, pieces: pieces.map((one) => {
      if (one.body !== 1) return one;
      const place = structuredClone(one.place!);
      place.coefficients[0] = 10;
      return { ...one, place };
    }) };
    let last: AutoMovieKinematicsClearanceMeasuring.ILast | null = null;
    for (const [input, repeat] of [
      [props, false], [props, true], [few, false], [few, true], [props, false],
      [jump, false], [jump, true], [props, false],
      [far, false], [far, true], [props, false],
    ] as const) {
      calls.length = 0;
      const cold = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: null }));
      const expected = calls.slice();
      assert.deepEqual(expected.map(([count, from, to]) => [count, from, to]), input === jump
        ? [[3, 0, 0.5], [3, 0.5, 1]] : [[input === few ? 2 : input === far ? 1 : 3, 0, 1]]);
      calls.length = 0;
      const warm: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[] = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last }));
      assert.deepEqual(warm, cold);
      assert.deepEqual(calls, repeat ? [] : expected);
      if (repeat && last) {
        // A copy of the rows alone cannot certify the order of a shared search.
        const detached: AutoMovieKinematicsClearanceMeasuring.ILast = { ...last, measured: [...last.measured] };
        assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: detached })), cold);
        assert.deepEqual(calls, expected);
      }
      const context = ground.open(input.pieces);
      const report = reportPairs(context, false, []);
      assert.deepEqual(reportPairs(context, false, warm), report);
      if (last) assert.deepEqual(reportPairs(context, false, last.measured), report);
      last = { ...input, measured: warm };
    }

    // Keep one complete search while a different path is tried. Returning
    // to the original may reuse all three pairs only as a group.
    const original: AutoMovieKinematicsClearanceMeasuring.ILast = { ...props, measured: acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...props, last: null })) };
    const changed: AutoMovieKinematicsClearanceMeasuring.ILast = { ...jump, measured: acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...jump, last: null })) };
    calls.length = 0;
    assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...jump, last: null, lastSearch: original })), changed.measured);
    assert.deepEqual(calls.map(([pairs, start, end]) => [pairs, start, end]), [[3, 0, 0.5], [3, 0.5, 1]]);
    calls.length = 0;
    for (const previous of [null, changed])
      assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...props, last: previous, lastSearch: original })), original.measured);
    assert.equal(calls.length, 0);

    // The preceding step and the latest complete search here may both
    // differ from the group at the same point of the previous edition.
    const smaller: AutoMovieKinematicsClearanceMeasuring.ILast = { ...few, measured: acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...few, last: null })) };
    calls.length = 0;
    const histories = { last: smaller, lastSearch: changed, besideSearch: original };
    assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...props, ...histories })), original.measured);
    assert.equal(calls.length, 0);
    const detached = { ...original, measured: [...original.measured] };
    assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...props, ...histories, besideSearch: detached })), original.measured);
    assert.deepEqual(calls.map(([pairs, start, end]) => [pairs, start, end]), [[3, 0, 1]]);
  });

  test("a changed solid at the same ordinal invalidates an earlier box bound without a staging token", () => {
    const original = pass(0, 4);
    const first = measure(original).found;
    const large = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.3 }, mass: 1, sites: [] });
    const { staging, schedule } = playStated({
      end: 10, clearance: { margin: 0.1 }, statements: [],
      bodies: [{ id: "post", rig: large, fixed: true }, { id: "runner", rig: BOX, place: [-0.82, 0, 0.35] }],
    });
    const input = {
      staging, schedule, pieces: original.pieces, moving: wholeOf(original), later: [],
      prepared: acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
    };
    const prior = { schedule, pieces: input.pieces, moving: input.moving, later: [], measured: first };
    const fresh = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: null }));
    assert.equal(first[0]!.clearance.answer, "clear");
    assert.equal(fresh[0]!.clearance.answer, "below");
    assert.deepEqual(askBehind(input, prior), [input.moving[0]!.interval]);
    assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: prior })), fresh);
    const context = openContext(input);
    assert.deepEqual(reportPairs(context, false, first), reportPairs(context, false, []));
    // Replay the same paths with the smaller staged solids, keeping the played rigs unchanged.
    const small = { ...context, staging: original.staging };
    const report = reportPairs(small, false, []);
    assert.notDeepEqual(report, reportPairs(context, false, []));
    assert.deepEqual(reportPairs(small, false, fresh), report);
  });

  test("a missing breach leaves the rest of the search unproven", (): void => {
    const original: AutoMovieKinematicsClearanceMeasuring.IMovement = pass(0, 2);
    const z = [...strays(0.35, 0, -0.1, 2, 10), ...strays(0.35, 0, -0.1, 6, 10).slice(1)];
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 2, 2.1, 2.2, 6, 6.1, 6.2, 10),
      coefficients: Float64Array.from(z.flatMap((row) => [0, 0, 0, 0, 0, 0, 0, 0, ...row])),
    };
    const movement: AutoMovieKinematicsClearanceMeasuring.IMovement = {
      ...original, pieces: original.pieces.map((one) => one.body === 1 ? { ...one, place } : one),
    };
    const moving: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] = wholeOf(movement);
    const measured: AutoMovieKinematicsClearanceMeasuring.IMeasurements = measure(movement).found;
    assert.deepEqual(measured.map(({ clearance }) => clearance.answer), ["below", "below"]);
    isNear(measured[0]!.clearance.worst!, 2.1, 0.001);
    isNear(measured[1]!.clearance.worst!, 6.1, 0.001);
    const context = openContext(movement);
    const { interval } = context.motion;
    const { units, lawOf } = preparePairTable(context, movement.prepared.rules).during(interval);
    const law = lawOf(units[0]!, units[1]!);
    assert.ok(law !== null && typeof law !== "string");
    const withSearches = (rows: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]): AutoMovieKinematicsClearanceMeasuring.IMeasurements =>
      Object.assign([...rows], { searches: measured.searches });
    const recall = (rows: AutoMovieKinematicsClearanceMeasuring.IMeasurements) =>
      preparePairRecall(rows, movement.staging.staging.tolerance.time)(law, units[0]!, units[1]!, interval);
    const cold = reportPairs(context, false, []);
    assert.equal(cold.length, 2);
    assert.deepEqual(reportPairs(context, false, measured), cold);
    assert.equal(recall([...measured].reverse()), null);
    assert.deepEqual(recall(withSearches([...measured].reverse()))?.map(({ worst }) => worst),
      measured.map(({ clearance }) => clearance.worst));
    const last: AutoMovieKinematicsClearanceMeasuring.ILast = {
      schedule: movement.schedule, pieces: movement.pieces, moving, later: [], measured,
    };
    assert.deepEqual(askBehind(movement, last), []);
    for (const one of measured) {
      for (const rows of [withSearches([one]), withSearches([one, one])]) {
        const incomplete: AutoMovieKinematicsClearanceMeasuring.ILast = { ...last, measured: rows };
        assert.equal(recall(rows), null);
        assert.deepEqual(reportPairs(context, false, rows), cold);
        assert.deepEqual(askBehind(movement, incomplete), [{ start: 0, end: 10 }]);
        assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
          ...movement, moving, later: [], last: incomplete,
        })), measured);
      }
    }
    assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...movement, moving, later: [], last })), measured);
  });

  test("a clear solid cannot cover a breach on its link outside the changed time", (): void => {
    for (const reversed of [false, true]) {
      const link = BOX.links[0]!;
      const low = link.solids[0]!;
      const high = { ...low, id: "high", transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } } };
      const rig: IAutoMovieRig = { ...BOX, links: [{ ...link, solids: reversed ? [high, low] : [low, high] }] };
      const { staging, schedule, motion } = playStated({
        end: 10, instants: { late: 8 }, clearance: { margin: 0.1 },
        bodies: [{ id: "post", rig: BOX, fixed: true }, { id: "runner", rig, place: [-0.82, 0, 0.35] }],
        statements: [{
          type: "meeting", id: "higher", during: { type: "interval", from: { type: "instant", id: "late" }, to: null },
          a: { bodies: ["post"] }, b: { bodies: ["runner"], only: [{ body: "runner", part: "high" }] },
          law: { type: "clear", margin: 0.2 },
        }],
      });
      const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
      // The lower box still passes at a distance of 0.05 m at 4.1 s.
      // Both movements have the very same knots. Only the detour at 6 s changes.
      const movement = (aside: number): AutoMovieKinematicsClearanceMeasuring.IMovement => {
        const times = Float64Array.of(0, 4, 4.1, 4.2, 6, 6.1, 6.2, 10);
        const z = [...strays(0.35, 0, -0.1, 4, 10), ...strays(0.35, 0, aside, 6, 10).slice(1)];
        const place: IAutoMovieStagedCurve = {
          kind: "place", width: 3, times,
          coefficients: Float64Array.from(z.flatMap((row, i) => [
            -0.82 + 0.2 * times[i]!, 0.2, 0, 0, 0, 0, 0, 0, ...row,
          ])),
        };
        return {
          staging, schedule, prepared,
          pieces: viewPieces(staging, motion).map((one) => one.body === 1 ? { ...one, place } : one),
        };
      };
      const before = movement(0);
      const after = movement(0.02);
      const wide = { moving: [{ body: 1, interval: motion.interval }], later: [] };
      const measured = acceptStaged(measureClearances({ ...before, ...wide, last: null }));
      const last: AutoMovieKinematicsClearanceMeasuring.ILast = { ...wide, schedule, pieces: before.pieces, measured };
      const breach = measured.find(({ clearance }) => clearance.answer === "below")?.clearance;
      assert.ok(breach);
      isNear(breach.worst!, 4.1, 0.001);
      isNear(breach.least!, 0.05, 0.001);
      assert.ok(measured.some(({ clearance }) => clearance.answer === "clear" && clearance.gap === breach.gap &&
        clearance.interval.start <= breach.interval.start && clearance.interval.end >= breach.interval.end));
      assert.deepEqual(askBehind(movement(0), last), []);
      assert.deepEqual(acceptStaged(measureClearances({ ...movement(0), ...wide, last })), measured);
      const pending: AutoMovieKinematicsClearanceMeasuring.ILast = {
        ...last, measured: measured.map((one): AutoMovieKinematicsClearanceMeasuring.IMeasured => one.clearance !== breach ? one : {
          ...one, clearance: { ...breach, answer: "untested", least: null, worst: null, missing: "Missing pose" },
        }),
      };
      const cold = acceptStaged(measureClearances({ ...after, ...wide, last: null }));
      assert.ok(cold.some(({ clearance }) => clearance.answer === "below" && clearance.worst === breach.worst));
      for (const previous of [last, pending]) {
        const asked = askBehind(after, previous);
        assert.deepEqual(asked.filter(({ start }) => start === 0), [{ start: 0, end: 8 }, { start: 0, end: 8 }]);
        assert.deepEqual(acceptStaged(measureClearances({ ...after, ...wide, last: previous })), cold);
      }
      const cut = [0, 4.1].map((start, i) => ({ body: 1, interval: { start, end: i === 0 ? 4.1 : 10 } }));
      const request = { ...before, moving: cut, later: [] };
      const split = acceptStaged(measureClearances({ ...request, last: null }));
      assert.deepEqual(acceptStaged(measureClearances({ ...request, last })), split);
      assert.deepEqual(acceptStaged(measureClearances({
        ...before, ...wide, last: { ...last, moving: cut, measured: split },
      })), measured);
    }
  });

  test("the carrier changes the distance to a detached branch from 0.3 m to -0.1 m", () => {
    const side = (part: string) => ({ bodies: ["one"], only: [{ body: "one", part }] });
    const rig: IAutoMovieRig = {
      ...BOX,
      links: ["base", "slide", "a", "b"].map((id, index) => ({
        id, mass: null, solids: index < 2 ? [] : [{
          kind: "sphere" as const, id: "pad-" + id, material: BOX.materials![0]!.id,
          radius: 0.1, transform: TRIAL_ORIGIN,
        }],
      })),
      joints: ["slide", "a", "b"].map((child) => ({
        id: child + "-joint", child, parent: child === "slide" ? "base" : "slide",
        frame: { ...TRIAL_ORIGIN, position: { x: child === "a" ? 0.5 : 0, y: 0, z: 0 } },
        motion: { type: "axes", axes: [{
          id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, rest: 0, range: null,
        }] },
      })),
    };
    const { staging, schedule, motion } = playStated({
      end: 1, bodies: [{ id: "one", rig }],
      statements: [{
        type: "meeting", id: "pads", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        a: side("a"), b: side("b"), law: { type: "clear", margin: 0.001 },
      }],
    });
    const resolved = staging.bodies[0]!.rig;
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [resolved] }));
    const interval = motion.interval;
    const wide = { moving: [{ body: 0, interval }], later: [] };
    const part = {
      link: resolved.links.findIndex(({ id }) => id === "a"),
      place: standCurve("place", [0.5, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    };
    const movement = (offset: number, detached: boolean): AutoMovieKinematicsClearanceMeasuring.IMovement => ({
      staging, schedule, prepared,
      pieces: viewPieces(staging, motion).map((one) => ({
        ...one, parted: detached ? [part] : [],
        still: Float64Array.from(resolved.coordinates, ({ of }) => of === "slide-joint" ? offset : 0),
      })),
    });
    for (const detached of [false, true]) {
      const before = movement(0, detached), after = movement(0.4, detached);
      const measured = acceptStaged(measureClearances({ ...before, ...wide, last: null }));
      const last: AutoMovieKinematicsClearanceMeasuring.ILast = { schedule, pieces: before.pieces, ...wide, measured };
      assert.deepEqual(measured.map(({ clearance }) => clearance.answer), ["clear"]);
      isNear(measured[0]!.clearance.least!, 0.3, 1e-12);
      assert.deepEqual(askBehind(after, last), detached ? [interval] : []);
      const warm = acceptStaged(measureClearances({ ...after, ...wide, last }));
      const cold = acceptStaged(measureClearances({ ...after, ...wide, last: null }));
      assert.deepEqual(warm.map(({ clearance }) => clearance.answer), [detached ? "below" : "clear"]);
      isNear(warm[0]!.clearance.least!, detached ? -0.1 : 0.3, 1e-12);
      if (detached) assert.deepEqual(warm, cold);
      else assert.deepEqual(warm.map(({ clearance }) => clearance.answer), cold.map(({ clearance }) => clearance.answer));
    }

    // Literal-gap point-like fixture (tiny radius 1e-6 -> centre distance 0.5 m -> 0.1 m) AND
    // carried-body holder move (0.4 m translation on an external holder body while body's own curves stay fixed):
    // attached cancels with zero rechecks; detached detects holder motion and matches cold (#8098).
    const pointRig: IAutoMovieRig = {
      ...rig,
      links: rig.links.map((link) => ({
        ...link,
        solids: link.solids.map((s) => (s.kind === "sphere" ? { ...s, radius: 1e-6 } : s)),
      })),
    };
    const holderRig: IAutoMovieRig = { ...BOX, id: "external-holder" };
    const carried = playStated({
      end: 1,
      bodies: [
        { id: "holder", rig: holderRig, place: [0, 0, 0] },
        { id: "one", rig: pointRig, place: [0, 0, 0], by: { relation: "carry", body: "holder" } },
      ],
      statements: [
        {
          type: "relation", id: "carry", lead: 1,
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          meet: "frames", a: { type: "body", body: "holder" }, b: { type: "body", body: "one" },
        },
        {
          type: "meeting", id: "pads",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          a: { ...side("a"), carried: false }, b: { ...side("b"), carried: false }, law: { type: "clear", margin: 0.2 },
        },
      ],
    });
    const carriedResolved = carried.staging.bodies[1]!.rig;
    const carriedPrepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: carried.staging.bodies.map((b) => b.rig) }));
    const carriedWide = { moving: [{ body: 1, interval }], later: [] };
    const carriedPart = {
      link: carriedResolved.links.findIndex(({ id }) => id === "a"),
      place: standCurve("place", [0.5, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    };
    const carriedMove = (holderX: number, detached: boolean): AutoMovieKinematicsClearanceMeasuring.IMovement => ({
      staging: carried.staging,
      schedule: carried.schedule,
      prepared: carriedPrepared,
      pieces: viewPieces(carried.staging, carried.motion).map((one) =>
        one.body === 0
          ? { ...one, place: standCurve("place", [holderX, 0, 0], interval) }
          : { ...one, parted: detached ? [carriedPart] : [] },
      ),
    });
    for (const detached of [false, true]) {
      const before = carriedMove(0, detached);
      const after = carriedMove(0.4, detached);
      const measured = acceptStaged(measureClearances({ ...before, ...carriedWide, last: null }));
      const last: AutoMovieKinematicsClearanceMeasuring.ILast = { schedule: carried.schedule, pieces: before.pieces, ...carriedWide, measured };
      assert.equal(measured.length, 1);
      isNear(measured[0]!.clearance.least!, 0.5 - 2e-6, 1e-9);
      assert.deepEqual(askBehind(after, last), detached ? [interval] : []);
      const warm = acceptStaged(measureClearances({ ...after, ...carriedWide, last }));
      const cold = acceptStaged(measureClearances({ ...after, ...carriedWide, last: null }));
      assert.deepEqual(warm.map(({ clearance }) => clearance.answer), [detached ? "below" : "clear"]);
      isNear(warm[0]!.clearance.least!, (detached ? 0.1 : 0.5) - 2e-6, 1e-9);
      assert.deepEqual(warm, cold);
    }
  });

  test("is proven again only over the time in which one of both moves otherwise", (): void => {
    const [before, now] = [pass(0, 4), pass(-0.02, 4)];
    const cold = measure(now);
    const warm = measure(now, before);
    assert.deepEqual(cold.asked.map(({ start, end }) => [start, end]), [[0, 10]]);
    assert.equal(warm.asked.length, 1);
    isNear(warm.asked[0]!.start, 4, 1e-12);
    isNear(warm.asked[0]!.end, 4 + 2 * HALF, 1e-12);
    // The answer is that of a first look, with a distance that is never larger than the true one.
    const answersOf = (found: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[]) =>
      found.map(({ clearance: { a, answer, b, interval } }) => ({ a, answer, b, interval }));
    assert.deepEqual(answersOf(warm.found), answersOf(cold.found));
    assert.deepEqual(warm.found.map(({ clearance }) => clearance.answer), ["clear"]);
    const least: number = warm.found[0]!.clearance.least!;
    assert.ok(least <= 0.13 + 1e-9 && least > 0.1, `${least}`);
  });

  test("a pair that comes too near is found with the seconds of a first look", (): void => {
    const [before, now] = [pass(0, 4), pass(-0.1, 4)];
    const [cold, warm] = [measure(now).found, measure(now, before).found];
    assert.deepEqual(warm.map(({ clearance }) => clearance.answer), ["below"]);
    assert.deepEqual(cold.map(({ clearance }) => clearance.answer), ["below"]);
    const [a, b] = [cold[0]!.clearance, warm[0]!.clearance];
    isNear(a.interval.start, b.interval.start, 0.001);
    isNear(a.interval.end, b.interval.end, 0.001);
    isNear(a.least!, b.least!, 0.001);
    // Nothing was clear all the time there, so the way back is proven as a whole.
    assert.deepEqual(measure(before, now).asked.map(({ start, end }) => [start, end]), [[0, 10]]);
  });

  test("stands before the first second that is another one, however long the movement is then", (): void => {
    const [before, now] = [pass(-0.02, 4), pass(-0.02, 4, 12)];
    const { asked, found } = measure(now, before);
    assert.deepEqual(asked.map(({ start, end }) => [start, end]), [[10, 12]]);
    assert.deepEqual(found.map(({ clearance: { answer, interval } }) => [answer, interval]), [["clear", { start: 0, end: 12 }]]);
  });

  test("two links of one body are proven again where a joint between them moves otherwise, wherever the body goes", (): void => {
    const during = { type: "interval", from: { type: "instant", id: "start" }, to: null } as const;
    const side = (part: string) => ({ bodies: ["one"], only: [{ body: "one", part }] });
    const { staging, schedule, motion } = playStated({
      end: 10, bodies: [{ id: "one", rig: TWO_LEGGED_RIG }],
      statements: [
        { type: "meeting", id: "shanks", during, a: side("left-shank"), b: side("right-shank"), law: { type: "clear", margin: 0.001 } },
        { type: "meeting", id: "arms", during, a: side("right-shank"), b: side("forearm"), law: { type: "clear", margin: 0.001 } },
      ],
    });
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const { coordinates } = staging.bodies[0]!.rig;
    const knee: number = coordinates.findIndex(({ of }) => of === "left-shank");
    /** The left knee bends by some degrees more at the fourth second, and the whole body goes along by a rate. */
    const movement = (bend: number, rate: number): AutoMovieKinematicsClearanceMeasuring.IMovement => ({
      staging, schedule, prepared,
      pieces: viewPieces(staging, motion).map((one): IAutoMovieResolvedPieces => ({
        ...one,
        place: { kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, rate, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        coordinates: one.coordinates.map((curve, coordinate) => (coordinate !== knee ? curve : {
          kind: "scalar", width: 1, times: knotsOf(4, 10), coefficients: Float64Array.from(strays(20, 0, bend, 4, 10).flat()),
        })),
      })),
    });
    const wide = { moving: [{ body: 0, interval: { start: 0, end: 10 } }], later: [] };
    const before: AutoMovieKinematicsClearanceMeasuring.IMovement = movement(0, 0);
    const known = acceptStaged(measureClearances({ ...before, ...wide, last: null }));
    assert.deepEqual(known.map(({ clearance }) => clearance.answer), ["clear", "clear"]);
    const last: AutoMovieKinematicsClearanceMeasuring.ILast = { schedule, pieces: before.pieces, ...wide, measured: known };
    assert.deepEqual(askBehind(movement(0, 0.5), last), []);
    const bent = askBehind(movement(5, 0.5), last);
    assert.equal(bent.length, 1);
    isNear(bent[0]!.start, 4, 1e-12);
    isNear(bent[0]!.end, 4 + 2 * HALF, 1e-12);
  });

  test("an edit inside one of N intervals reuses unchanged intervals with O(1) proof work", (): void => {
    const run = (count: number): { readonly coldCalls: number; readonly warmCalls: number; readonly undoCalls: number } => {
      const instants: Record<string, number> = {};
      for (let i: number = 1; i < count; ++i) instants[`cut${i}`] = i;
      const { staging, schedule, motion } = playStated({
        end: count,
        instants,
        clearance: { margin: 0.1 },
        bodies: [
          { id: "post", rig: BOX, fixed: true },
          { id: "close", rig: BOX, place: [0.09, 0, 0] },
          { id: "far", rig: BOX, place: [4, 0, 0] },
        ],
        statements: Array.from({ length: count }, (_, i) => ({
          type: "meeting" as const,
          id: `m${i}`,
          during: {
            type: "interval" as const,
            from: { type: "instant" as const, id: i === 0 ? "start" : `cut${i}` },
            to: i + 1 === count ? null : { type: "instant" as const, id: `cut${i + 1}` },
          },
          a: { bodies: ["post"] },
          b: { bodies: ["close"] },
          law: { type: "clear" as const, margin: 0.1 + (i % 2) * 0.01 },
        })),
      });
      const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
      const basePieces = viewPieces(staging, motion);
      const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
      const makePieces = (editedSpan: number | null, offset: number, negZeroAt: number | null = null): readonly IAutoMovieResolvedPieces[] =>
        basePieces.map((one) => {
          if (one.body !== 1) return one;
          const coeffs = new Float64Array(12 * count);
          for (let i: number = 0; i < count; ++i) {
            const x: number = i === editedSpan ? 0.09 + offset : 0.09;
            const y: number = i === negZeroAt ? -0 : 0;
            coeffs[12 * i] = x;
            coeffs[12 * i + 4] = y;
          }
          return {
            ...one,
            place: { kind: "place", width: 3, times, coefficients: coeffs },
          };
        });
      const moving = [
        { body: 1, interval: motion.interval },
        { body: 2, interval: motion.interval },
      ];
      const base = prepareMovementGround({ staging, schedule, prepared });
      let proveCalls: number = 0;
      const provedIntervals: [number, number][] = [];
      const ground: ReturnType<typeof prepareMovementGround> = {
        ...base,
        pairs: {
          ...base.pairs,
          shapes: {
            ...base.pairs.shapes,
            proveOver: (bodies) => {
              const real = base.pairs.shapes.proveOver(bodies);
              return (request) => {
                ++proveCalls;
                const { from, to } = request.domain[0]!;
                provedIntervals.push([from, to]);
                return real(request);
              };
            },
          },
        },
      };
      const original = makePieces(null, 0);
      const edited = makePieces(2, 0.02);
      proveCalls = 0;
      provedIntervals.length = 0;
      const coldOriginal = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, prepared, pieces: original, moving, later: [], last: null, ground,
      }));
      const coldCalls = proveCalls;
      assert.equal(coldCalls, count);

      const lastOriginal: AutoMovieKinematicsClearanceMeasuring.ILast = {
        staging, schedule, pieces: original, moving, later: [], measured: coldOriginal,
      };
      proveCalls = 0;
      provedIntervals.length = 0;
      const warmEdited = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, prepared, pieces: edited, moving, later: [], last: lastOriginal, ground,
      }));
      const warmCalls = proveCalls;
      const warmProved = provedIntervals.slice();
      const coldEdited = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, prepared, pieces: edited, moving, later: [], last: null, ground,
      }));
      assert.deepEqual(warmEdited, coldEdited);
      assert.deepEqual(warmProved, [[2, 3]]);

      // Negative control: signed zero change (-0 vs +0) inside interval [0, 1] must invalidate [0, 1].
      const negZero = makePieces(2, 0.02, 0);
      proveCalls = 0;
      provedIntervals.length = 0;
      const warmNegZero = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, prepared, pieces: negZero, moving, later: [],
        last: { staging, schedule, pieces: edited, moving, later: [], measured: warmEdited },
        ground,
      }));
      const negZeroProved = provedIntervals.slice();
      assert.deepEqual(negZeroProved, [[0, 1]]);
      assert.deepEqual(warmNegZero, acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, prepared, pieces: negZero, moving, later: [], last: null, ground,
      })));

      // Undo back to original from edited only re-measures the single reverted interval [2, 3].
      proveCalls = 0;
      provedIntervals.length = 0;
      const warmUndo = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({
        staging, schedule, prepared, pieces: original, moving, later: [],
        last: { staging, schedule, pieces: edited, moving, later: [], measured: warmEdited },
        ground,
      }));
      const undoCalls = proveCalls;
      assert.deepEqual(provedIntervals, [[2, 3]]);
      assert.deepEqual(warmUndo, coldOriginal);
      return { coldCalls, warmCalls, undoCalls };
    };

    const small = run(8);
    const large = run(16);
    assert.deepEqual(small, { coldCalls: 8, warmCalls: 1, undoCalls: 1 });
    assert.deepEqual(large, { coldCalls: 16, warmCalls: 1, undoCalls: 1 });
  });
});
