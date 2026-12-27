import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring as Measuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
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
function pass(aside: number, second: number, end: number = 10): Measuring.IMovement {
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
    prepared: acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
  };
}

const wholeOf = ({ schedule }: Measuring.IMovement): readonly Measuring.ISpan[] =>
  [{ body: 1, interval: { start: schedule.seconds[0]!, end: schedule.seconds[1]! } }];

/** The times over which pairs are still asked behind an earlier look. */
function askBehind(movement: Measuring.IMovement, last: Measuring.ILast | null): readonly IAutoMovieMotionInterval[] {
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
function measure(movement: Measuring.IMovement, before: Measuring.IMovement | null = null): {
  readonly asked: readonly IAutoMovieMotionInterval[];
  readonly found: readonly Measuring.IMeasured[];
} {
  const last: Measuring.ILast | null = before && {
    schedule: before.schedule, pieces: before.pieces, moving: wholeOf(before), later: [], measured: measure(before).found,
  };
  return {
    asked: askBehind(movement, last),
    found: acceptStaged(measureClearances({ ...movement, moving: wholeOf(movement), later: [], last })),
  };
}

const isNear = (a: number, b: number, error: number): void => assert.ok(Math.abs(a - b) <= error, `${a} is not ${b}`);

describe("What is known of a pair from an earlier look", (): void => {
  test("a clear solid cannot cover omitted time, another solid or another resolution", (): void => {
    const movement: Measuring.IMovement = pass(0, 4);
    const moving: readonly Measuring.ISpan[] = wholeOf(movement);
    const found: readonly Measuring.IMeasured[] = measure(movement).found;
    const last: Measuring.ILast = {
      schedule: movement.schedule, pieces: movement.pieces, moving, later: [], measured: found,
    };
    const first: Measuring.IMeasured = found[0]!;
    assert.equal(first.clearance.answer, "clear");
    const whole = { start: 0, end: 10 };
    assert.deepEqual(askBehind(movement, last), []);
    const early = [{ body: 1, interval: { start: 0, end: 4 } }];
    const partial = acceptStaged(Measuring.measure({ ...movement, moving: early, later: [], last: null }));
    assert.deepEqual(partial.map(({ clearance }) => clearance.interval), [early[0]!.interval]);
    assert.deepEqual(askBehind(movement, { ...last, moving: early, measured: partial }), [{ start: 4, end: 10 }]);
    const proof: Measuring.IPairProof = first.proof!;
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
      const prior: Measuring.ILast = { ...last, measured: [{ ...first, proof: other }] };
      assert.deepEqual(askBehind(movement, prior), [whole]);
      const replay = acceptStaged(Measuring.measure({ ...movement, moving, later: [], last: prior }));
      assert.deepEqual(replay, found);
    }
    assert.deepEqual(askBehind(movement, last), []);
  });

  test("adjacent searches cover both sides of a cut and separated ones leave the middle to measure", (): void => {
    const before: Measuring.IMovement = pass(0, 4);
    const changed: Measuring.IMovement = pass(-0.1, 4);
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
      const measured = acceptStaged(Measuring.measure({ ...before, moving, later: [], last: null }));
      const last = { schedule: before.schedule, pieces: before.pieces, moving, later: [], measured };
      assert.deepEqual(askBehind(before, last), resume === 4 ? [] : [{ start: 4, end: 6 }]);
      assert.deepEqual(reportPairs(context, false, measured), found);
      const asked = askBehind(changed, last);
      assert.equal(asked.length, 1);
      assert.equal(asked[0]!.start, 4);
      isNear(asked[0]!.end, resume === 4 ? 4.2 : 6, 1e-12);
      const next = acceptStaged(Measuring.measure({ ...changed, moving: whole, later: [], last }));
      assert.deepEqual(next.map(({ clearance }) => clearance.answer), ["below"]);
      isNear(next[0]!.clearance.worst!, cold[0]!.clearance.worst!, 0.001);
      isNear(next[0]!.clearance.least!, cold[0]!.clearance.least!, 0.001);
      assert.deepEqual(reportPairs(openContext(changed), false, next), reportPairs(openContext(changed), false, []));
    }
  });

  test("a shared pose budget follows the whole group, a companion break and undo", (): void => {
    const { staging, schedule, motion } = playStated({
      end: 1, clearance: { margin: 0.1 }, statements: [],
      bodies: [0, 0.09, 0.18].map((x, index) => ({
        id: "box" + index, rig: BOX, place: [[x, 0.01], 0, 0],
      })),
    });
    const prepared = acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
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
    let last: Measuring.ILast | null = null;
    for (const [input, repeat] of [
      [props, false], [props, true], [few, false], [few, true], [props, false],
      [jump, false], [jump, true], [props, false],
    ] as const) {
      calls.length = 0;
      const cold = acceptStaged(Measuring.measure({ ...input, last: null }));
      const expected = calls.slice();
      assert.deepEqual(expected.map(([count, from, to]) => [count, from, to]), input === jump
        ? [[3, 0, 0.5], [3, 0.5, 1]] : [[input === few ? 2 : 3, 0, 1]]);
      calls.length = 0;
      const warm: readonly Measuring.IMeasured[] = acceptStaged(Measuring.measure({ ...input, last }));
      assert.deepEqual(warm, cold);
      assert.deepEqual(calls, repeat ? [] : expected);
      const context = ground.open(input.pieces);
      const report = reportPairs(context, false, []);
      assert.deepEqual(reportPairs(context, false, warm), report);
      if (last) assert.deepEqual(reportPairs(context, false, last.measured), report);
      last = { ...input, measured: warm };
    }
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
      prepared: acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
    };
    const prior = { schedule, pieces: input.pieces, moving: input.moving, later: [], measured: first };
    const fresh = acceptStaged(Measuring.measure({ ...input, last: null }));
    assert.equal(first[0]!.clearance.answer, "clear");
    assert.equal(fresh[0]!.clearance.answer, "below");
    assert.deepEqual(askBehind(input, prior), [input.moving[0]!.interval]);
    assert.deepEqual(acceptStaged(Measuring.measure({ ...input, last: prior })), fresh);
    const context = openContext(input);
    assert.deepEqual(reportPairs(context, false, first), reportPairs(context, false, []));
    // Replay the same paths with the smaller staged solids, keeping the played rigs unchanged.
    const small = { ...context, staging: original.staging };
    const report = reportPairs(small, false, []);
    assert.notDeepEqual(report, reportPairs(context, false, []));
    assert.deepEqual(reportPairs(small, false, fresh), report);
  });

  test("a missing breach leaves the rest of the search unproven", (): void => {
    const original: Measuring.IMovement = pass(0, 2);
    const z = [...strays(0.35, 0, -0.1, 2, 10), ...strays(0.35, 0, -0.1, 6, 10).slice(1)];
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 2, 2.1, 2.2, 6, 6.1, 6.2, 10),
      coefficients: Float64Array.from(z.flatMap((row) => [0, 0, 0, 0, 0, 0, 0, 0, ...row])),
    };
    const movement: Measuring.IMovement = {
      ...original, pieces: original.pieces.map((one) => one.body === 1 ? { ...one, place } : one),
    };
    const moving: readonly Measuring.ISpan[] = wholeOf(movement);
    const measured: readonly Measuring.IMeasured[] = measure(movement).found;
    assert.deepEqual(measured.map(({ clearance }) => clearance.answer), ["below", "below"]);
    isNear(measured[0]!.clearance.worst!, 2.1, 0.001);
    isNear(measured[1]!.clearance.worst!, 6.1, 0.001);
    const context = openContext(movement);
    const { interval } = context.motion;
    const { units, lawOf } = preparePairTable(context, movement.prepared.rules).during(interval);
    const law = lawOf(units[0]!, units[1]!);
    assert.ok(law !== null && typeof law !== "string");
    const recall = (rows: readonly Measuring.IMeasured[]) =>
      preparePairRecall(rows, movement.staging.staging.tolerance.time)(law, units[0]!, units[1]!, interval);
    const cold = reportPairs(context, false, []);
    assert.equal(cold.length, 2);
    assert.deepEqual(reportPairs(context, false, measured), cold);
    assert.deepEqual(recall([...measured].reverse())?.map(({ worst }) => worst),
      measured.map(({ clearance }) => clearance.worst));
    const last: Measuring.ILast = {
      schedule: movement.schedule, pieces: movement.pieces, moving, later: [], measured,
    };
    assert.deepEqual(askBehind(movement, last), []);
    for (const one of measured) {
      for (const rows of [[one], [one, one]]) {
        const incomplete: Measuring.ILast = { ...last, measured: rows };
        assert.equal(recall(rows), null);
        assert.deepEqual(reportPairs(context, false, rows), cold);
        assert.deepEqual(askBehind(movement, incomplete), [{ start: 0, end: 10 }]);
        assert.deepEqual(acceptStaged(Measuring.measure({
          ...movement, moving, later: [], last: incomplete,
        })), measured);
      }
    }
    assert.deepEqual(acceptStaged(Measuring.measure({ ...movement, moving, later: [], last })), measured);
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
      const prepared = acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
      // The lower box still passes at a distance of 0.05 m at 4.1 s.
      // Both movements have the very same knots. Only the detour at 6 s changes.
      const movement = (aside: number): Measuring.IMovement => {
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
      const last: Measuring.ILast = { ...wide, schedule, pieces: before.pieces, measured };
      const breach = measured.find(({ clearance }) => clearance.answer === "below")?.clearance;
      assert.ok(breach);
      isNear(breach.worst!, 4.1, 0.001);
      isNear(breach.least!, 0.05, 0.001);
      assert.ok(measured.some(({ clearance }) => clearance.answer === "clear" && clearance.gap === breach.gap &&
        clearance.interval.start <= breach.interval.start && clearance.interval.end >= breach.interval.end));
      assert.deepEqual(askBehind(movement(0), last), []);
      assert.deepEqual(acceptStaged(measureClearances({ ...movement(0), ...wide, last })), measured);
      const pending: Measuring.ILast = {
        ...last, measured: measured.map((one): Measuring.IMeasured => one.clearance !== breach ? one : {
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
    const prepared = acceptStaged(Measuring.prepare({ rigs: [resolved] }));
    const interval = motion.interval;
    const wide = { moving: [{ body: 0, interval }], later: [] };
    const part = {
      link: resolved.links.findIndex(({ id }) => id === "a"),
      place: standCurve("place", [0.5, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    };
    const movement = (offset: number, detached: boolean): Measuring.IMovement => ({
      staging, schedule, prepared,
      pieces: viewPieces(staging, motion).map((one) => ({
        ...one, parted: detached ? [part] : [],
        still: Float64Array.from(resolved.coordinates, ({ of }) => of === "slide-joint" ? offset : 0),
      })),
    });
    for (const detached of [false, true]) {
      const before = movement(0, detached), after = movement(0.4, detached);
      const measured = acceptStaged(measureClearances({ ...before, ...wide, last: null }));
      const last: Measuring.ILast = { schedule, pieces: before.pieces, ...wide, measured };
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
    const answersOf = (found: readonly Measuring.IMeasured[]) =>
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
    const prepared = acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const { coordinates } = staging.bodies[0]!.rig;
    const knee: number = coordinates.findIndex(({ of }) => of === "left-shank");
    /** The left knee bends by some degrees more at the fourth second, and the whole body goes along by a rate. */
    const movement = (bend: number, rate: number): Measuring.IMovement => ({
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
    const before: Measuring.IMovement = movement(0, 0);
    const known = acceptStaged(measureClearances({ ...before, ...wide, last: null }));
    assert.deepEqual(known.map(({ clearance }) => clearance.answer), ["clear", "clear"]);
    const last: Measuring.ILast = { schedule, pieces: before.pieces, ...wide, measured: known };
    assert.deepEqual(askBehind(movement(0, 0.5), last), []);
    const bent = askBehind(movement(5, 0.5), last);
    assert.equal(bent.length, 1);
    isNear(bent[0]!.start, 4, 1e-12);
    isNear(bent[0]!.end, 4 + 2 * HALF, 1e-12);
  });
});
