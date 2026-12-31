import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { frameMotion } from "../frame-moving/frameMotion";
import type { IPassState } from "../leg-solving/IPassState";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { openContact } from "../schedule-setting/openContact";
import { setTimes } from "../schedule-setting/setTimes";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createExcavatorRig } from "../test/trial/createExcavatorRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { commonArrival } from "./commonArrival";
import { meetContacts } from "./meetContacts";
import { meetGap } from "./meetGap";

test.each([8, 16])("A free second checks both gaps after separate first hits across %i cuts", (count) => {
  const origin = { x: 0, y: 0, z: 0 };
  let reads = 0;
  const gap = (holds: (second: number) => boolean): AutoMovieKinematicsMeetingTime.IProps => ({
    interval: { start: 0, end: 1 }, step: 1 / count, tolerance: 1e-6,
    goers: [{ leaves: 0, at: origin, start: 0, speed: 1, acceleration: null, braking: null, detour: 1, wants: null }],
    target: (second) => {
      ++reads;
      return { success: true, value: { at: { ...origin, x: holds(second) ? second : 2 }, recedes: 0 } };
    },
  });
  const angle = gap((at) => at >= 0.5 && at <= 0.75);
  const ask = (again: number) => commonArrival([
    gap((at) => at <= 0.25 || at >= again), angle,
  ], 0.5, [0.25, 0.5, 0.625, 0.75]);
  // Opaque moving gaps cannot certify absence between samples: report undecided, not missed.
  assert.deepEqual(ask(1), { success: true, value: { type: "undecided" } });
  assert.deepEqual(ask(0.75), { success: true, value: { type: "met", second: 0.75 } });
  assert.deepEqual(ask(0.625), { success: true, value: { type: "met", second: 0.625 } });
  assert.ok(reads <= 2 * count + 100, String(reads));
});

test("commonArrival distinguishes narrow moving overlap, certified standing exclusion and boundary ties", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const step = 1 / 30;
  const goer = { leaves: 0, at: origin, start: 0, speed: 1, acceleration: null, braking: null, detour: 1, wants: null };
  // Narrow feasible window (0.4h, 0.6h) between adjacent probe samples on moving opaque targets:
  // without a cut, neither sample hits, so commonArrival must report undecided rather than missed.
  const narrow = (at: number): boolean => at > 0.4 * step && at < 0.6 * step;
  const moving = (holds: (at: number) => boolean): AutoMovieKinematicsMeetingTime.IProps => ({
    interval: { start: 0, end: step }, step, tolerance: 1e-6, goers: [goer],
    target: (second) => ({ success: true, value: { at: { ...origin, x: holds(second) ? 0 : 2 }, recedes: 0 } }),
  });
  const withoutCut = commonArrival([moving(() => true), moving(narrow)], 0, []);
  assert.deepEqual(withoutCut, { success: true, value: { type: "undecided" } });
  const withCut = commonArrival([moving(() => true), moving(narrow)], 0, [0.5 * step]);
  assert.ok(withCut.success && withCut.value.type === "met");
  assert.ok(withCut.value.second > 0.4 * step && withCut.value.second <= 0.5 * step);

  // Certified standing separation: stationary targets with recedes === 0 certify exclusion in O(1) reads.
  for (const duration of [8, 16]) {
    let standingReads = 0;
    const steady = (x: number): AutoMovieKinematicsMeetingTime.IProps => ({
      interval: { start: 0, end: duration }, standing: true, step: 1 / 30, tolerance: 1e-6, goers: [goer],
      target: () => {
        ++standingReads;
        return { success: true, value: { at: { ...origin, x }, recedes: 0 } };
      },
    });
    const missed = commonArrival([steady(duration + 1), steady(0.5)], 0.5, []);
    assert.deepEqual(missed, { success: true, value: { type: "missed" } });
    assert.ok(standingReads <= 4, `expected O(1) <= 4 standing reads for duration ${duration}, got ${standingReads}`);

    // Positive control: feasible standing targets bisect directly without stepping every 1/30 s.
    standingReads = 0;
    const hit = commonArrival([steady(duration - 0.5), steady(0.5)], 0.5, []);
    assert.ok(hit.success && hit.value.type === "met");
    assert.ok(Math.abs(hit.value.second - (duration - 0.5)) <= 1e-6);
    assert.ok(standingReads <= 60, `expected direct bisection reads <= 60, got ${standingReads}`);
  }

  // Singleton interval [end, end]: no open interior exists, so failure at end certifies missed.
  const atPoint = (holds: (at: number) => boolean): AutoMovieKinematicsMeetingTime.IProps => ({
    interval: { start: step, end: step }, step, tolerance: 1e-6, goers: [goer],
    target: (second) => ({ success: true, value: { at: { ...origin, x: holds(second) ? 0 : 2 }, recedes: 0 } }),
  });
  const singleton = commonArrival([atPoint(() => false), atPoint(() => true)], step, []);
  assert.deepEqual(singleton, { success: true, value: { type: "missed" } });

  // Review P1 counterexample A: individual search interpolates to `first = end = h` where
  // position fails (gap 2), while both hold at the midpoint cut `h / 2`.
  // commonArrival must examine cuts inside [interval.start, first) and NOT falsely certify missed.
  const posA = moving((at) => at <= 0.5 * step);
  const angA: AutoMovieKinematicsMeetingTime.IProps = {
    interval: { start: 0, end: step }, step, tolerance: 1e-6, goers: [goer],
    target: (at) => ({
      success: true,
      value: { at: { ...origin, x: at === 0.5 * step ? 0 : at >= step ? step : 2 }, recedes: 0 },
    }),
  };
  const atMidCut = commonArrival([posA, angA], step, [0.5 * step]);
  assert.ok(atMidCut.success && atMidCut.value.type === "met", `expected met at cut h/2, got ${JSON.stringify(atMidCut)}`);
  assert.ok(atMidCut.value.second <= 0.5 * step + 1e-6);

  // Review P1 counterexample B: `first = end = h` on an open interval [0, h] without cuts
  // on opaque moving targets must report undecided, never a false certified miss.
  const openAtEnd = commonArrival([posA, angA], step, []);
  assert.deepEqual(openAtEnd, { success: true, value: { type: "undecided" } });

  // Review P1 counterexample C: standing shortcut domain with mid-interval non-zero-start departure.
  // A leaves at 0 from rest (speed 1, unbounded accel/braking) and covers 0.25 before B leaves at 0.5
  // with start = 1, braking = 1 (making joinCovers = -Infinity at end = 1).
  const goerA = { leaves: 0, at: origin, start: 0, speed: 1, acceleration: null, braking: null, detour: 1, wants: null };
  const goerB = { leaves: 0.5, at: origin, start: 1, speed: 1, acceleration: 1, braking: 1, detour: 1, wants: null };
  let splitReads = 0;
  const standingSplit = (gap: number): AutoMovieKinematicsMeetingTime.IProps => ({
    interval: { start: 0, end: 1 }, standing: true, step: 1 / 30, tolerance: 1e-6,
    goers: [goerA, goerB],
    target: () => {
      ++splitReads;
      return { success: true, value: { at: { ...origin, x: gap }, recedes: 0 } };
    },
  });
  const splitHit = commonArrival([standingSplit(0.25), standingSplit(0)], 0, []);
  assert.ok(splitHit.success && splitHit.value.type === "met", `expected met at 0.25 before B departs, got ${JSON.stringify(splitHit)}`);
  assert.ok(Math.abs(splitHit.value.second - 0.25) <= 1e-6, `expected 0.25, got ${splitHit.value.second}`);

  // Certified miss control on the same piecewise-monotone standing pair: gap 0.6 cannot be covered
  // on [0, 0.5] (max 0.5) nor on (0.5, 1] (B needs 1s to brake to 0), certified in O(G) reads.
  splitReads = 0;
  const splitMiss = commonArrival([standingSplit(0.6), standingSplit(0)], 0, []);
  assert.deepEqual(splitMiss, { success: true, value: { type: "missed" } });
  assert.ok(splitReads <= 8, `expected O(G) <= 8 reads for piecewise standing miss, got ${splitReads}`);

  // Certified moving-target conjunction via `enclose` across N and 2N durations:
  // certifies missed in O(1) target reads instead of stepping and returning undecided.
  for (const duration of [8, 16]) {
    let enclosedReads = 0;
    const boundedMoving = (leastGap: number): AutoMovieKinematicsMeetingTime.IProps => ({
      interval: { start: 0, end: duration },
      step: 1 / 30,
      tolerance: 1e-6,
      goers: [{ ...goer, speed: 0.1 }],
      enclose: () => leastGap,
      target: () => {
        ++enclosedReads;
        return { success: true, value: { at: { ...origin, x: leastGap }, recedes: 0 } };
      },
    });
    const certMiss = commonArrival([boundedMoving(duration), boundedMoving(0)], 0, []);
    assert.deepEqual(certMiss, { success: true, value: { type: "missed" } });
    assert.ok(enclosedReads <= 2, `expected O(1) <= 2 reads for certified moving miss over ${duration}s, got ${enclosedReads}`);
  }
});

/** What the last statement asks for in the step of a body, with the movement before it. */
const ask = <Value>(
  staging: IAutoMovieStaging,
  name: string,
  work: (answer: ReturnType<typeof meetGap>, apart: (second: number) => number, timed: ITimed) => Value,
): Value =>
  withTimed(staging, (timed) => {
    const laid = layBase(timed);
    assert.ok(laid.success);
    const number: number = timed.staging.statements.length - 1;
    const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => timed.staging.bodies[body]!.id === name));
    const apart = (second: number): number => {
      const placed = frameMotion(timed, laid.value.pieces, timed.staging.statements[number]!.frames.slice(0, 2), second, "left");
      assert.ok(placed.success);
      const [a, b] = placed.value.map(({ at }) => at.position);
      return AutoMovieGeometryMath.hypot(a!.x - b!.x, a!.y - b!.y, a!.z - b!.z);
    };
    return work(meetGap(timed, laid.value, step, openContact(timed, number), []), apart, timed);
  });

/** The box comes as near to the cart as `most`, and covers 3 m in a second. */
const nears = (most: number): IAutoMovieStaging =>
  createDrive([
    {
      type: "instant", id: "met",
      bounds: [{
        after: atMoment("begin"), least: 0.01,
        prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), distance: 3, seconds: 1, power: 1 },
      }],
    },
    {
      type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: ["box"],
      aim: { type: "measure", measure: { type: "distance", from: onBody("cart"), to: onBody("box") }, within: { most } },
    },
  ]);

/** A machine that brings its hook near its own tracks. */
const folds = (most: number): IAutoMovieStaging => {
  const statements: readonly IAutoMovieStagingStatement[] = [
    momentAt("begin", 0), momentAt("end", 4),
    { type: "instant", id: "met", bounds: [{ after: atMoment("begin"), least: 0.01 }] },
    {
      type: "goal", id: "folds", when: { type: "moment", at: atMoment("met") },
      aim: { type: "measure", measure: { type: "distance", from: onBody("machine", "tracks"), to: onBody("machine", "hook") }, within: { most } },
    },
  ];
  return { ...TRIAL_SETTING, id: "own", end: atMoment("end"), bodies: [placeBody("machine", createExcavatorRig(1), {}, true)], statements };
};

describe("A free second of a contact that is no meeting of two frames of two bodies", (): void => {
  test("a distance comes when what lacks of it is covered in the wanted time", (): void => {
    ask(nears(0.5), "box", (answer, apart) => {
      assert.ok(answer.success && answer.value !== null);
      const { least } = answer.value.bound;
      near(3 * least, apart(least) - 0.5, 0.01, "the way of the box to half a metre from the cart");
      assert.ok(3 * (least - 0.05) < apart(least - 0.05) - 0.5);
    });
  });

  test("a distance that is there already takes no time", (): void => {
    ask(nears(9), "box", (answer) => near(answer.value!.bound.least, 0.01, 1e-3, "the least time that is stated"));
  });

  test("a step that moves nothing of the contact asks for nothing", (): void => {
    ask(nears(0.5), "cart", (answer) => assert.deepEqual(answer, { success: true, value: null }));
  });

  test("a target on the same body is reached by the joints between both, at their limits", (): void => {
    ask(folds(1), "machine", (answer, apart, { staging }) => {
      assert.ok(answer.success && answer.value !== null);
      const { least, limit } = answer.value.bound;
      assert.ok(apart(0) > 1 && least > 0.01 && least < 4, `${least} s`);
      assert.ok(limit?.type === "limit");
      assert.equal(limit.body, staging.bodies[0]!.id);
    });
    const [near1, near2] = [1, 3].map((most) => ask(folds(most), "machine", (answer) => answer.value!.bound.least));
    assert.ok(near2! < near1!, "the shorter way takes less time");
  });

  test("a moving two-unit contact reports undecided with null bound through meetGap and meetContacts when unverified", (): void => {
    const empty: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
    const twoUnit = (most: number): IAutoMovieStaging => createDrive([
      momentAt("limit", most),
      {
        type: "instant", id: "met",
        bounds: [{
          after: atMoment("begin"), least: 0.01, most,
          prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), distance: 3, seconds: 1, power: 1 },
        }],
      },
      {
        type: "relation",
        id: "dock",
        during: { type: "interval", from: atMoment("met"), to: atMoment("end") },
        a: onBody("cart"),
        b: onBody("box"),
        meet: "frames",
        hold: {
          x: { type: "held", value: 0 },
          y: { type: "held", value: 0 },
          z: { type: "held", value: 0 },
          turnY: { type: "held", value: 0 },
        },
      },
    ]);
    // Narrow window where the moving cart target is not closed at any sampled instant:
    // meetGap must report undecided with null value (no bogus least bound).
    withTimed(twoUnit(0.05), (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const number = timed.staging.statements.length - 1;
      const step = timed.steps.findIndex(({ stretches }) =>
        stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const gapAnswer = meetGap(timed, laid.value, step, openContact(timed, number), []);
      assert.equal(gapAnswer.success, false);
      assert.equal(gapAnswer.value, null);
      assert.ok(gapAnswer.errors.every(({ kind }) => kind === "undecided"), JSON.stringify(gapAnswer.errors));
    });

    // Caller path through meetContacts -> meetGap on a moving distance goal with a tight deadline:
    // both bodies move so findFree opens the contact; meetContacts records the undecided finding
    // and does not retime from an unverified sample.
    const tightDistance: IAutoMovieStaging = createDrive([
      momentAt("limit", 0.05),
      {
        type: "path", id: "box-drift",
        during: { type: "interval", from: atMoment("begin"), to: atMoment("end") },
        pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("box"), in: { type: "world" }, attitude: { type: "free" },
          points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 1.05, y: 0, z: 0 } }],
        },
      },
      {
        type: "instant", id: "met",
        bounds: [{
          after: atMoment("begin"), least: 0.01, most: 0.05,
          prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), distance: 3, seconds: 1, power: 1 },
        }],
      },
      {
        type: "goal", id: "nears", when: { type: "moment", at: atMoment("met") }, roots: ["box"],
        aim: { type: "measure", measure: { type: "distance", from: onBody("cart"), to: onBody("box") }, within: { most: 0.2 } },
      },
    ]);
    withTimed(tightDistance, (timed) => {
      assert.ok(timed.open.length > 0, "expected moving distance goal in timed.open");
      const laid = layBase(timed);
      assert.ok(laid.success);
      const step = timed.steps.findIndex(({ stretches }) =>
        stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const told: string[] = [];
      const trackedTimed: ITimed = {
        ...timed,
        passes: { ...timed.passes, tell: (finding) => { told.push(finding.kind); } },
      };
      const retimed = meetContacts(trackedTimed, empty, step, laid.value, (next) =>
        setTimes({ passes: trackedTimed.passes, staging: trackedTimed.staging, reads: trackedTimed.reads, ways: trackedTimed.ways.map(({ way }) => way), state: next }));
      assert.equal(retimed.next, null);
      assert.ok(told.includes("undecided"), JSON.stringify(told));
    });

    // Positive control: with sufficient time on the same moving two-unit relation, meetGap succeeds.
    withTimed(twoUnit(4), (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const number = timed.staging.statements.length - 1;
      const step = timed.steps.findIndex(({ stretches }) =>
        stretches.some(({ body }) => timed.staging.bodies[body]!.id === "box"));
      const gapAnswer = meetGap(timed, laid.value, step, openContact(timed, number), []);
      assert.equal(gapAnswer.success, true);
      assert.ok(gapAnswer.value !== null && gapAnswer.value.bound.least > 0);
    });
  });
});
