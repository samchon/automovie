import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMotionSampling,
} from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedViolation,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigMass,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAimMeasure,
  IAutoMovieStagingInterval,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { cutStaged } from "../internal/test/cutStaged";
import { drawFollowers } from "../internal/test/drawFollowers";
import { drawWheel } from "../internal/test/drawWheel";
import { raiseBoom } from "../internal/test/raiseBoom";
import { readStaged } from "../internal/test/readStaged";
import { stageBases } from "../internal/test/stageBases";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";

type IPlainBase = stageBases.IPlainBase;
type IPlainWish = stageBases.IPlainWish;
import { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsStagingReporting } from "./AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

type IChecked = AutoMovieKinematicsBaseChecking.IChecked;
type IProps = AutoMovieKinematicsBaseChecking.IProps;
type ILast = AutoMovieKinematicsBaseChecking.ILast;
type Name = Pick<IAutoMovieStagingValue, "of" | "axis">;
type IMiss = AutoMovieKinematicsBaseChecking.IMiss;

/** Every miss of a look with its cells. */
function missesOf({ answers: { requirements, supports, clearances } }: IChecked): readonly IMiss[] {
  return [...requirements, ...supports, ...clearances].flatMap(({ violations }) => violations);
}

/** Each miss touches the cells of its time, and the greatest one of them is its own. */
function assertCells(misses: readonly IMiss[]): void {
  assert.ok(misses.length > 0);
  for (const { interval: { start, end }, weight, cells: { first, weights } } of misses) {
    assert.equal(first, Math.floor(60 * start));
    assert.equal(weights.length, Math.max(1, Math.ceil(60 * end) - first));
    assert.ok(weights.every((one) => one >= 0));
    assert.ok(Math.abs(Math.max(...weights) - weight) <= 1e-9 * weight);
  }
}

/** What a turn may pass its range by, 0.001 rad in degrees. */
const PAST: number = 0.18 / Math.PI;

/** Degrees from the lowest to the highest value of {@link raiseBoom}. */
function rise(highest: number): number {
  return highest + 20;
}

describe("What a movement does not meet", (): void => {
  /** The same machine without limits of speed, so that its range alone is left. */
  const unhurried = (props: IProps): IProps => ({
    ...props,
    staging: {
      ...props.staging,
      bodies: props.staging.bodies.map((body) => ({
        ...body,
        rig: {
          ...body.rig,
          rig: {
            ...body.rig.rig,
            joints: (body.rig.rig.joints ?? []).map((joint) =>
              joint.motion.type !== "axes" ? joint : {
                ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map(({ speed: _, ...axis }) => axis) },
              }),
          },
        },
      })),
    },
  });
  const check = (highest: number, more: Partial<IProps> = {}): IChecked =>
    acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...unhurried(raiseBoom(highest)), ...more }));

  test.each([8, 16])("only rate checks partition %i named seconds on the first declared stroke", (count) => {
    for (const request of ["range", "speed", "acceleration", "miss", "range"]) {
      const rig: IAutoMovieRig = {
        ...EXCAVATOR_RIG,
        joints: EXCAVATOR_RIG.joints!.map((joint) =>
          joint.motion.type !== "axes" ? joint : {
            ...joint, motion: {
              ...joint.motion,
              axes: joint.motion.axes.map(({ speed, acceleration, ...axis }) => ({
                ...axis,
                ...(request === "speed" ? { speed } : {}),
                ...(request === "acceleration" ? { acceleration } : {}),
              })),
            },
          }),
      };
      const stroke = raiseBoom(request === "miss" ? 60 : 15, count, rig);
      const seconds = stroke.schedule.seconds.slice();
      let partitions = 0;
      let visits = 0;
      Object.defineProperty(seconds, "filter", {
        value(predicate: (second: number) => boolean) {
          ++partitions;
          return Float64Array.prototype.filter.call(seconds, (second) => {
            ++visits;
            return predicate(second);
          });
        },
      });
      const checked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
        ...stroke, schedule: { ...stroke.schedule, seconds },
      }));
      assert.ok(checked.answers.requirements.some(({ asked, parts, untested }) =>
        asked!.name.endsWith("/boom/range") && parts!.length > 0 && untested.length === 0));
      assert.equal(checked.violations.length, request === "miss" ? 1 : 0);
      if (request === "miss") assert.ok(Math.abs(checked.violations[0]!.worst - 3) < 1e-3);
      const expected = request === "speed" || request === "acceleration" ? 1 : 0;
      assert.deepEqual([partitions, visits], [expected, expected * seconds.length], request);
    }
  });

  test("a movement within every range asks for no solve, and its ranges were tested", (): void => {
    const { violations, spans, answers } = acceptStaged(AutoMovieKinematicsBaseChecking.check(raiseBoom(15)));
    assert.equal(violations.length, 0);
    assert.equal(spans.length, 0);
    assert.ok(answers.requirements.some(({ asked, parts, untested }) =>
      asked!.name.endsWith("/boom/range") && parts!.length > 0 && untested.length === 0));
  });

  test("a range that is left is named with its seconds and its amount", (): void => {
    const { violations } = check(60);
    const [found] = violations;
    assert.equal(violations.length, 1);
    assert.ok(found && found.of.type === "limit" && found.of.part === "boom");
    assert.ok(Math.abs(found.worst - 3) < 1e-3);
    assert.ok(Math.abs(Math.abs(found.remains.value) - 15) < 1e-6);
    // The breach begins where the allowance of a turn is used up.
    const half: number = 3 * Math.sqrt(1 - (65 + PAST) / 80);
    assert.ok(Math.abs(found.interval.start - (3 - half)) < 1e-9);
  });

  test("a miss is told for each sixtieth of a second, and a further knot changes none of them", (): void => {
    const props: IProps = unhurried(raiseBoom(60));
    /** The same parabola, written in several pieces. */
    const cut = (...inside: readonly number[]): IProps => {
      const times: readonly number[] = [0, ...inside, 6];
      const rise: number = 80;
      const coefficients = Float64Array.from(times.slice(0, -1).flatMap((second) => [-20 + (2 * rise * second) / 3 - (rise * second * second) / 9, (2 * rise) / 3 - (2 * rise * second) / 9, -rise / 9, 0]));
      return {
        ...props,
        pieces: props.pieces.map((one) => ({ ...one, coordinates: one.coordinates.map((curve) => curve && { ...curve, times: Float64Array.from(times), coefficients }) })),
      };
    };
    const missed = (asked: IProps): readonly IMiss[] => missesOf(acceptStaged(AutoMovieKinematicsBaseChecking.check(asked)));
    const [whole, ...others] = missed(cut());
    assert.ok(whole && others.length === 0);
    assertCells([whole]);
    for (const [index, weight] of whole.cells.weights.entries()) {
      // The cell that is nearest to 3 seconds holds its greatest value at its near border.
      const cell: number = whole.cells.first + index;
      const away: number = Math.max(0, cell / 60 - 3, 3 - (cell + 1) / 60);
      assert.ok(Math.abs(weight - (15 - (rise(60) * away * away) / 9) / PAST) < 1e-6 / PAST);
    }
    const [divided] = missed(cut(1.7, 2.61, 3.333));
    assert.deepEqual([divided!.cells.first, divided!.cells.weights.length], [whole.cells.first, whole.cells.weights.length]);
    for (const [index, weight] of divided!.cells.weights.entries()) assert.ok(Math.abs(weight - whole.cells.weights[index]!) < 1e-6);
  });

  test("a speed that is passed on every way through the same poses says how far, and more time ends it", (): void => {
    const missed = (seconds: number): readonly IMiss[] => {
      const keys = [[20, 0], [20 + seconds, 40]].map(([second, value]) => [second!, [{ of: "boom", value: value!, rate: 0 }]] as const);
      const staged = stageBases([EXCAVATOR_RIG], [[]], [{ from: 20, to: 40, keys }], 60);
      const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...staged, carried: [] }));
      return missesOf(acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...staged, pieces, masses: [], clearances: [], wanted: [], interval: { start: 0, end: 60 }, last: null })));
    };
    const speed = (seconds: number): IMiss | undefined => missed(seconds).find(({ of }) => of.type === "limit" && of.part === "boom" && of.field === "speed");
    const limit: number = (speed(1)!.of as Extract<IAutoMovieStagingOpponent, { readonly type: "limit" }>).limit.value;
    // The mean of a way of 40 degrees passes the limit, however the way runs between both rests.
    const fast: number = 40 / (1.25 * limit);
    assert.ok(Math.abs(speed(fast)!.certain! - 0.25 * limit) < 1e-9 * limit);
    // Here only the middle of the cubic does, which is half as fast again as the mean.
    assert.equal(speed(40 / (0.8 * limit))!.certain, 0);
    // A mean that passes it by less than the tolerance of time takes away asks for none.
    assert.equal(speed(40 / ((1 + 1e-7) * limit))!.certain, 0);
    assert.equal(speed(40 / (0.6 * limit)), undefined);
    // Neither time nor a knot is told where a range is left.
    assert.ok(missesOf(check(60)).every((one) => one.certain === undefined));
  });

  test("one coordinate beyond its range opens that coordinate alone", (): void => {
    const [span, ...others] = check(60).spans;
    assert.ok(span && others.length === 0);
    assert.deepEqual(span.unknowns.map((one) => [one.body, one.root, [...one.coordinates]]), [[1, false, [1]]]);
    assert.ok(span.interval.start < span.violated.start && span.interval.end > span.violated.end);
    assert.ok(span.seconds.length <= 3 && span.seconds.includes(span.worst));
  });

  test("how far a range is left changes the open set in nothing", (): void => {
    const open = (highest: number): readonly (readonly [number, boolean, readonly number[]])[] =>
      check(highest).spans.flatMap((span) => span.unknowns.map((one) => [one.body, one.root, [...one.coordinates]] as const));
    for (const highest of [46, 50, 90]) assert.deepEqual(open(highest), open(60));
  });

  test("a tighter angle reveals a breach below one milliradian", (): void => {
    const request = unhurried(raiseBoom(45.02));
    const { staging } = request;
    for (const angle of [0.03, 0.01, 0.03]) {
      const declaration = { ...staging.staging, tolerance: { ...staging.staging.tolerance, angle } };
      const result = acceptStaged(AutoMovieKinematicsBaseChecking.check({
        ...request, staging: { ...staging, staging: declaration },
      }));
      assert.equal(result.violations.length, angle < 0.02 ? 1 : 0);
    }
  });

  test("a range may be passed by 0.001 rad, and a fault of a few milliseconds beyond is found", (): void => {
    const within: IChecked = check(45 + 0.99 * PAST);
    assert.deepEqual([within.violations.length, within.spans.length], [0, 0]);
    const { violations: [found, ...others] } = check(45 + 1.0001 * PAST);
    assert.ok(found && others.length === 0 && found.interval.end - found.interval.start < 0.01);
    // It is told from the end of the range, not from the end of the allowance.
    assert.ok(Math.abs(found.remains.value - 1.0001 * PAST) < 1e-6);
  });

  test("behind another look the answer is that of a first one, and what did not move is not tested again", (): void => {
    const look = (highest: number, checked: IChecked): ILast => ({ ...unhurried(raiseBoom(highest)), checked });
    const request = unhurried(raiseBoom(60));
    const prepared = AutoMovieKinematicsBaseChecking.prepare(request);
    const first = acceptStaged(AutoMovieKinematicsBaseChecking.check(request));
    for (const highest of [60, 15, 60]) {
      const now = { ...request, pieces: raiseBoom(highest).pieces };
      assert.deepEqual(AutoMovieKinematicsBaseChecking.check({
        ...now, prepared, beside: [{ ...request, checked: first }],
      }), AutoMovieKinematicsBaseChecking.check(now));
    }
    for (const [before, now] of [[15, 60], [60, 15], [60, 50]] as const)
      assert.deepEqual(check(now, { last: look(before, check(before)) }), check(now));
    // The answer of another movement is handed beside the curves of this one, so whoever keeps it shows that it did not test.
    assert.equal(check(60, { last: look(60, check(15)) }).violations.length, 0);
  });

  test("a look that ends earlier than the last one tests only what had a miss", (): void => {
    const last: ILast = { ...unhurried(raiseBoom(60)), checked: check(60) };
    const { start, end } = last.checked.violations[0]!.interval;
    // Before the miss, inside of it and behind it.
    for (const until of [start / 2, (start + end) / 2, (end + 6) / 2]) {
      const interval = { start: 0, end: until };
      assert.deepEqual(check(60, { interval, last }), check(60, { interval }));
    }
    // A miss behind the end is not told there, and is as soon as the look reaches its seconds.
    assert.deepEqual([start / 2, 6].map((until) => check(60, { interval: { start: 0, end: until }, last }).violations.length), [0, 1]);
    // An answer of another movement shows what was kept.
    const interval = { start: 0, end: (start + end) / 2 };
    assert.equal(check(60, { interval, last: { ...last, checked: check(15) } }).violations.length, 0);
    assert.equal(check(15, { interval, last: { ...last, pieces: raiseBoom(15).pieces } }).violations.length, 0);
  });
});

describe("What is solved for a movement of 60 seconds", (): void => {
  /**
   * One coordinate of each rig with its greatest value and the time in which it crosses its
   * range by a cubic: a driven hinge, a hinge of a back and a direction of a ball without a
   * limit.
   */
  const JOINTS: readonly { readonly rig: IAutoMovieRig; readonly name: Name; readonly beside: Name; readonly most: number; readonly crosses: number }[] = [
    { rig: EXCAVATOR_RIG, name: { of: "boom" }, beside: { of: "bucket" }, most: 45, crosses: Math.max((1.5 * 110) / 25, Math.sqrt((6 * 110) / 40)) },
    { rig: FOUR_LEGGED_RIG, name: { of: "loin", axis: "flex" }, beside: { of: "chest", axis: "flex" }, most: 15, crosses: (1.5 * 25) / 500 },
    { rig: TWO_LEGGED_RIG, name: { of: "upper-arm", axis: "x" }, beside: { of: "upper-arm", axis: "twist" }, most: 160, crosses: Infinity },
  ];

  /** A stay at rest from 0 to 60 seconds. */
  const rest = (names: readonly Name[], correction?: IPlainBase["correction"]): IPlainBase => ({
    from: 0, to: 60, keys: [[0, names.map((name) => ({ ...name, value: 0 }))]], ...(correction === undefined ? {} : { correction }),
  });
  const look = (
    rig: IAutoMovieRig, bases: readonly IPlainBase[], wishes: readonly IPlainWish[], more: Partial<IProps> = {},
  ): IChecked & Pick<IProps, "pieces"> => {
    const staged = stageBases([rig], [[]], bases, 60, wishes);
    const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...staged, carried: [] }));
    const props: IProps = { ...staged, pieces, masses: [], clearances: [], wanted: [], interval: { start: 0, end: 60 }, last: null, ...more };
    return { ...acceptStaged(AutoMovieKinematicsBaseChecking.check(props)), pieces };
  };
  const set = ({ unknowns, statements }: IAutoMovieResolvedSpan): unknown =>
    [unknowns.map((one) => [one.body, one.root, [...one.coordinates]]), [...statements]];

  test("a range is left between the seconds at which the curve passes it", (): void => {
    for (const { rig, name, most } of JOINTS) {
      const keys = [[20, 0], [27, most + 5], [34, 0]].map(([second, value]) => [second ?? 0, [{ ...name, value: value ?? 0, rate: 0 }]] as const);
      const { violations, untested, answers, pieces } = look(rig, [{ from: 20, to: 34, keys }], []);
      assert.deepEqual([violations.length, untested.length], [1, 0]);
      const { interval, worst, remains } = violations[0]!;
      assert.ok(Math.abs(worst - 27) < 1e-6 && Math.abs(remains.value - 5) < 1e-9);
      const curve = pieces[0]!.coordinates.find((one) => one !== null)!;
      for (const second of [interval.start, interval.end]) {
        const value = new Float64Array(1);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value);
        assert.ok(Math.abs(value[0]! - most - PAST) < 1e-9);
      }
      assert.ok(interval.start > 20 && interval.start < 27 && interval.end > 27 && interval.end < 34);
      // Before it and behind it the same limit was tested too.
      const parts = answers.requirements.find((one) => one.violations.length > 0)!.parts!;
      assert.deepEqual([parts[0]!.start, parts.at(-1)!.end], [0, 60]);
    }
  });

  test("a wish opens the same coordinates however far it is missed", (): void => {
    for (const { rig, name, beside, most } of JOINTS) {
      const span = (value: number): IAutoMovieResolvedSpan => {
        const { spans } = look(rig, [rest([name, beside])], [{ ...name, from: 40, least: value, may: [beside] }]);
        assert.equal(spans.length, 1);
        return spans[0]!;
      };
      const first: IAutoMovieResolvedSpan = span(most / 30);
      assert.equal(first.unknowns[0]!.coordinates.length, 2);
      assert.deepEqual([...first.seconds], [40]);
      for (let step: number = 2; step <= 30; ++step) {
        const next: IAutoMovieResolvedSpan = span((step * most) / 30);
        assert.deepEqual(set(next), set(first));
        assert.deepEqual(next.interval, first.interval);
      }
    }
  });

  test("nobody begins to correct sooner than the slowest joint needs", (): void => {
    for (const { rig, name, most, crosses } of JOINTS) {
      const late: IPlainWish = { ...name, from: 59, least: most / 2 };
      const [alone] = look(rig, [rest([name])], [late]).spans;
      assert.ok(Math.abs(alone!.interval.start - Math.max(59 - crosses, 0)) < 1e-9);
      assert.ok(Math.abs(alone!.interval.end - Math.min(59 + crosses, 60)) < 1e-9);
      // A wish that is met cuts the time, and one that is met long before does not matter.
      const [behind] = look(rig, [rest([name])], [late, { ...name, from: 1, most: 1 }]).spans;
      assert.ok(Math.abs(behind!.interval.start - Math.max(59 - crosses, 1)) < 1e-9);
      const [near] = look(rig, [rest([name])], [late, { ...name, from: 58.95, most: 1 }]).spans;
      assert.equal(near!.interval.start, 58.95);
    }
  });

  test("the author states how long a correction grows and what it may move", (): void => {
    for (const { rig, name, beside, most } of JOINTS) {
      const wish: IPlainWish = { ...name, from: 40, least: most / 2, may: [beside], root: true };
      const span = (correction?: IPlainBase["correction"]): IAutoMovieResolvedSpan | undefined => look(rig, [rest([name, beside], correction)], [wish]).spans[0];
      assert.deepEqual(span({ fade: { before: 3, after: 2 } })!.interval, { start: 37, end: 42 });
      assert.equal(span()!.unknowns[0]!.root, true);
      const named = span({ by: [{ body: "body-0", ...name }] })!.unknowns[0]!;
      assert.deepEqual([named.root, named.coordinates.length], [true, 1]);
      assert.equal(span({ root: false })!.unknowns[0]!.root, false);
      // With nothing to move there is no solve, and the miss stays reported.
      const none = look(rig, [rest([name, beside], { by: [], root: false })], [wish]);
      assert.deepEqual([none.spans.length, none.violations.length], [0, 1]);
    }
  });

  test("wishes that share a joint at one time are one solve and all others are apart", (): void => {
    for (const { rig, name, beside, most } of JOINTS) {
      const pair = (one: readonly Name[], second: number): number =>
        look(rig, [rest([name, beside], { fade: { before: 1, after: 1 } })], [
          { ...name, from: 30, least: most / 2, may: one }, { ...beside, from: second, least: 5 },
        ]).spans.length;
      assert.equal(pair([], 30), 2);
      assert.equal(pair([beside], 30), 1);
      assert.equal(pair([beside], 31.5), 1);
      assert.equal(pair([beside], 40), 2);
    }
  });

  test("a sum, a table and a latch are tested over all the time and open both of their coordinates", (): void => {
    for (const { rig, name, beside } of JOINTS) {
      const tied = (coupling: NonNullable<IAutoMovieRig["couplings"]>[number], other: number): IChecked =>
        look({ ...rig, couplings: [coupling] }, [
          { from: 0, to: 60, keys: [[20, [{ ...name, value: 0, rate: 0 }]], [30, [{ ...name, value: 6, rate: 0 }]], [40, [{ ...name, value: 0, rate: 0 }]]] },
          { from: 0, to: 60, keys: [[20, [{ ...beside, value: 0, rate: 0 }]], [30, [{ ...beside, value: other, rate: 0 }]], [40, [{ ...beside, value: 0, rate: 0 }]]] },
        ], []);
      const sum = (most: number, other: number): IChecked => tied({
        type: "sum", id: "tie", terms: [{ coordinate: name, factor: 1 }, { coordinate: beside, factor: 1 }], range: { least: -50, most },
      }, other);
      assert.equal(sum(10, 4).violations.length, 0);
      const { violations: [over], spans: [span] } = sum(9, 4);
      assert.ok(over !== undefined && Math.abs(over.worst - 30) < 1e-6 && Math.abs(over.remains.value - 1) < 1e-9);
      assert.equal(span!.unknowns[0]!.coordinates.length, 2);

      const table = (other: number): IChecked => tied({
        type: "table", id: "tie", leader: name, follower: beside, rows: [{ leader: -180, follower: -90 }, { leader: 0, follower: 0 }, { leader: 180, follower: 90 }],
      }, other);
      assert.equal(table(3).violations.length, 0);
      assert.ok(Math.abs(table(4).violations[0]!.remains.value - 1) < 1e-9);

      const latch = (other: number): number =>
        tied({ type: "latch", id: "tie", locked: beside, by: name, free: { least: -1, most: 3 } }, other).violations.length;
      assert.deepEqual([latch(0), latch(4)], [0, 1]);
    }
  });
});

const HERE: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const instant = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });
const frameOf = (body: string, frame: string): IAutoMovieFrameReference => ({ type: "body", body, frame });

/** All of its mass in one place of the link. */
function point(mass: number, height: number): IAutoMovieRigMass {
  return { mass, centre: { x: 0, y: height, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } };
}

/** A foot 0.2 m wide of 10 kg, with arms at a height of 1 m that slide sideways and weigh as much. */
function rack(arms: number, mass: IAutoMovieRigMass | null = point(10, 0)): IAutoMovieRig {
  const list: readonly number[] = Array.from({ length: arms }, (_, index) => index);
  return {
    type: "rig", id: "rack", materials: [{ id: "stuff", friction: 0.8 }],
    links: [{ id: "foot", mass: point(10, 0.5), solids: [] }, ...list.map((index) => ({ id: `arm-${index}`, mass, solids: [] }))],
    joints: list.map((index) => ({
      id: `slide-${index}`, parent: "foot", child: `arm-${index}`, frame: { position: { x: 0, y: 1, z: 0 }, rotation: HERE.rotation },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
    })),
    sites: [
      {
        id: "under", on: { type: "link", id: "foot", frame: { position: HERE.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, material: "stuff",
        surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
      },
      { id: "hand", on: { type: "link", id: "arm-0", frame: HERE }, surface: { type: "point" } },
    ],
  };
}

/** A thing without joints. */
function box(mass: number): IAutoMovieRig {
  return {
    type: "rig", id: "box", links: [{ id: "box", mass: point(mass, 0), solids: [] }],
    sites: [{ id: "side", on: { type: "link", id: "box", frame: HERE }, surface: { type: "point" } }],
  };
}

interface IStood {
  /** How far the first arm is out at 30 seconds, metres. It goes there and back along a parabola. */
  readonly out: number;
  readonly rig?: IAutoMovieRig;

  /** Kilograms of a box that the first arm holds. */
  readonly load?: number;

  /** How far the root rises at 30 seconds, metres. */
  readonly rises?: number;

  /** Id of the instant at which nothing bears the foot any more. */
  readonly leaves?: string;
  readonly statements?: readonly IAutoMovieStagingStatement[];
  readonly last?: ILast;

  /** Where the frames of some statements have to be, by the id of the statement. */
  readonly wanted?: readonly (Pick<AutoMovieKinematicsBaseChecking.IWanted, "place" | "bends"> & { readonly id: string })[];

  /** How often the rack turns about `+Z` in the first 6 seconds. Nothing bears it then. */
  readonly turns?: number;

  /** Newtons along `+X` at a height of 1 m from 40 to 50 seconds, handed as a force. */
  readonly push?: number;

  /** The arm rests up to a second and then goes at one speed, metres per second, instead of there and back. */
  readonly kink?: { readonly second: number; readonly speed: number };

  /** Whether the rack is fixed to the ground. */
  readonly fixed?: boolean;

  /** What the movement has shown to strike each other. */
  readonly blows?: readonly AutoMovieKinematicsBaseChecking.IBlow[];

  /** The bodies whose root a simulation moves, and the ids of the relations whose force it finds, in every phase. */
  readonly loose?: { readonly bodies: readonly number[]; readonly relations: readonly string[] };

  /** The seconds in which the locks with a condition hold, by the id of the lock. */
  readonly opened?: Readonly<Record<string, readonly IAutoMovieMotionInterval[]>>;
}

function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
  return { kind, width: rows.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(0, 60), coefficients: Float64Array.from(rows.flat()) };
}

/** From 0 to a value at 30 seconds and back along a parabola. */
function there(most: number): readonly number[] {
  return [0, (4 * most) / 60, (-4 * most) / 3600, 0];
}

/** Turn evenly about `+Z` for 6 seconds and rest then, by a cubic for each twelfth of a turn. */
function turning(turns: number): IAutoMovieStagedCurve {
  const count: number = Math.ceil(12 * turns);
  const step: number = 6 / count;
  const speed: number = (Math.PI * turns) / 6;
  const rows = Array.from({ length: count }, (_, index): readonly number[] => {
    const [from, to]: readonly [number, number] = [speed * step * index, speed * step * (index + 1)];
    const joined = (a: number, u: number, b: number, v: number): readonly number[] =>
      [a, u, (3 * (b - a)) / step ** 2 - (2 * u + v) / step, (2 * (a - b)) / step ** 3 + (u + v) / step ** 2];
    return [
      0, 0, 0, 0, 0, 0, 0, 0,
      ...joined(Math.sin(from), speed * Math.cos(from), Math.sin(to), speed * Math.cos(to)),
      ...joined(Math.cos(from), -speed * Math.sin(from), Math.cos(to), -speed * Math.sin(to)),
    ];
  });
  const last: number = Math.PI * turns;
  return {
    kind: "attitude", width: 4, times: Float64Array.from([...rows.keys()].map((index) => index * step).concat(6, 60)),
    coefficients: Float64Array.from([...rows.flat(), 0, 0, 0, 0, 0, 0, 0, 0, Math.sin(last), 0, 0, 0, Math.cos(last), 0, 0, 0]),
  };
}

/** What a check of a rack found, with what a next look needs. */
interface IStand extends IChecked, Pick<IProps, "staging"> {
  readonly look: ILast;
}

/** Stand a rack on the ground for 60 seconds and check it. */
function stand({ out, rig = rack(1), load, rises = 0, leaves, statements = [], last = null, wanted = [], turns = 0, push, kink, fixed, blows, loose, opened }: Omit<IStood, "last"> & Partial<Pick<IProps, "last">>): IStand {
  const start = { in: { type: "world" as const }, place: HERE };
  const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
    type: "staging", id: "stands", tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: instant("s60"),
    bodies: [
      { id: "ground", rig: GROUND_RIG, fixed: true, start }, { id: "rack", rig, start, ...(fixed === undefined ? {} : { fixed }), ...(rig.loose === undefined ? {} : { simulates: rig.loose.map(({ id }) => id) }) },
      ...(load === undefined ? [] : [{ id: "load", rig: box(load), start: { in: frameOf("rack", "hand"), place: HERE } }]),
    ],
    statements: [
      ...[0, 6, 20, 25, 30, 35, 40, 50, 60].map((second): IAutoMovieStagingStatement => ({ type: "instant", id: `s${second}`, at: { type: "second", second } })),
      {
        type: "relation", id: "stands", meet: "surfaces", hold: {}, a: frameOf("ground", "top"), b: frameOf("rack", "under"),
        during: { type: "interval", from: instant("s0"), to: leaves === undefined ? null : instant(leaves) },
      },
      ...(load === undefined ? [] : [{
        type: "relation" as const, id: "carries", meet: "frames" as const, hold: {}, lead: 1, a: frameOf("rack", "hand"), b: frameOf("load", "side"),
        during: { type: "interval" as const, from: instant("s0"), to: null },
      }]),
      ...statements,
    ],
  }));
  const schedule: IAutoMovieResolvedSchedule = cutStaged(staging, 60);
  const interval: IAutoMovieMotionInterval = { start: 0, end: 60 };
  const none: readonly number[] = [0, 0, 0, 0];
  const numberOf = (id: string): number => staging.statements.findIndex(({ statement }) => "id" in statement && statement.id === id);
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map((body, number) => ({
    body: number, interval, holder: number === 2 ? numberOf("carries") : -1,
    place: curve("place", [none, number === 1 ? there(rises) : none, none]),
    attitude: number === 1 && turns > 0 ? turning(turns) : curve("attitude", [none, none, none, [1, 0, 0, 0]]),
    still: new Float64Array(body.rig.coordinates.length), coordinates: body.rig.coordinates.map((_, index) => (index > 0 ? null
      : kink === undefined ? curve("scalar", [there(out)])
      : { kind: "scalar", width: 1, times: Float64Array.of(0, kink.second, 60), coefficients: Float64Array.of(0, 0, 0, 0, 0, kink.speed, 0, 0) })),
  }));
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  const masses: readonly IAutoMovieResolvedMass[] = turns === 0 ? [] : [{
    bodies: Int32Array.of(1), phase: 0, interval: { start: 0, end: 6 }, mass: 20, centre: curve("place", [none, none, none]), load: null,
  }];
  const forces: readonly AutoMovieKinematicsBaseChecking.IForces[] | undefined = push === undefined ? undefined : schedule.phases.map((_, phase) => ({
    phase, bodies: Int32Array.of(1),
    applied: [{
      statement: numberOf("pushes"), moment: null, at: curve("place", [none, [1, 0, 0, 0], none]),
      force: { kind: "place", width: 3, times: Float64Array.of(0, 40, 50, 60), coefficients: Float64Array.from([0, push, 0].flatMap((x) => [x, ...new Array<number>(11).fill(0)])) },
    }],
  }));
  const asked: Omit<ILast, "checked"> = {
    staging, schedule, interval, pieces, masses, wanted: wanted.map(({ id, place, bends }) => ({ statement: numberOf(id), target: 0, place, attitude: null, ...(bends === undefined ? {} : { bends }) })), ...(forces === undefined ? {} : { forces }), ...(blows === undefined ? {} : { blows }),
    ...(loose === undefined ? {} : {
      loose: schedule.phases.map((_, phase) => ({ phase, bodies: Int32Array.from(loose.bodies), relations: Int32Array.from(loose.relations, numberOf) })),
    }),
  };
  const checked: IChecked = acceptStaged(AutoMovieKinematicsBaseChecking.check({
    reads, clearances: [], last, ...asked,
    ...(opened === undefined ? {} : { opened: Object.entries(opened).flatMap(([id, times]) => times.map((time) => ({ statement: numberOf(id), interval: time }))) }),
  }));
  return { ...checked, staging, look: { ...asked, checked } };
}

describe("Whether bodies stay on what bears them", (): void => {
  const balance = ({ of }: { readonly of: IAutoMovieStagingOpponent }): boolean => of.type === "limit" && of.field === "support";
  const fault = (stood: IStood): IAutoMovieResolvedViolation | undefined => {
    const [found, ...others] = stand(stood).violations.filter(balance);
    assert.equal(others.length, 0);
    return found;
  };

  test("a mass that stays over the foot holds over all the time", (): void => {
    // The common mass goes half as far as the arm.
    const { violations, untested, spans, answers } = stand({ out: 0.15 });
    assert.deepEqual([violations.length, untested.filter(balance).length, spans.length], [0, 0, 0]);
    const [{ parts }] = answers.supports as [AutoMovieKinematicsBaseChecking.IAnswer];
    assert.deepEqual([parts![0]!.start, parts!.at(-1)!.end], [0, 60]);
  });

  test("a mass beyond the edge is found from the second at which it passes it, with what is missing", (): void => {
    const found: IAutoMovieResolvedViolation | undefined = fault({ out: 0.4 });
    assert.ok(found !== undefined && found.statement === -1 && found.remains.unit === "m");
    assert.deepEqual([...found.bodies], [1]);
    // It passes the edge and the tolerance where the arm is 0.21 m out.
    const passes: number = 30 - 60 * Math.sqrt(0.25 - 0.21 / 1.6);
    assert.ok(found.interval.start <= passes + 0.01 && found.interval.start > passes - 1.5);
    assert.ok(found.interval.end >= 60 - passes - 0.01 && found.interval.end < 60 - passes + 1.5);
    assert.ok(Math.abs(found.worst - 30) < 6);
    assert.ok(found.remains.value <= -0.099 && found.remains.value >= -0.106);
  });

  test("each cell of a fault tells how far the mass lies beyond the edge there", (): void => {
    const own = missesOf(stand({ out: 0.4 })).filter(balance);
    assertCells(own);
    const [{ cells: { first, weights } }] = own as [IMiss];
    for (const [index, weight] of weights.entries()) {
      const [from, to]: readonly [number, number] = [(first + index) / 60, (first + index + 1) / 60];
      const outside = (second: number): number => (0.8 / 60) * second * (1 - second / 60) - 0.1;
      const most: number = from <= 30 && 30 <= to ? outside(30) : Math.max(outside(from), outside(to));
      // Each part is found to one tolerance. At its ends the fault lies on the border of it.
      if (most > 0.006) assert.ok(Math.abs(weight - most / 0.005) <= 1.3, `${weight} is not ${most / 0.005} in cell ${first + index}`);
    }
  });

  test("every joint that shifts the mass may mend it, and the root that is borne may not", (): void => {
    for (const arms of [1, 2]) {
      const [span, ...others] = stand({ out: 0.4, rig: rack(arms) }).spans;
      assert.ok(span !== undefined && others.length === 0);
      assert.deepEqual(span.unknowns.map((one) => [one.body, one.root, [...one.coordinates]]), [[1, false, Array.from({ length: arms }, (_, index) => index)]]);
    }
  });

  test("what is carried counts with its weight", (): void => {
    assert.equal(fault({ out: 0.15, load: 1 }), undefined);
    // 30 of 40 kilograms are 0.15 m out.
    const found: IAutoMovieResolvedViolation | undefined = fault({ out: 0.15, load: 20 });
    assert.deepEqual([...found!.bodies], [1, 2]);
    assert.ok(found!.remains.value <= -0.0115 && found!.remains.value >= -0.018);
  });

  test("a flight has no balance", (): void => {
    const { violations, untested, answers } = stand({ out: 0.4, leaves: "s6" });
    assert.deepEqual([violations.filter(balance).length, untested.filter(balance).length], [0, 0]);
    assert.equal(Math.max(...answers.supports.flatMap(({ parts = [] }) => parts).map(({ end }) => end)), 6);
  });

  test("an unknown mass and an unknown push leave it untested", (): void => {
    const unknown = stand({ out: 0.4, rig: rack(1, null) });
    assert.equal(unknown.violations.filter(balance).length, 0);
    assert.ok(unknown.untested.filter(balance).length > 0);

    const pushed = stand({
      out: 0.15,
      statements: [{
        type: "influence", id: "pushes", when: { type: "interval", from: instant("s40"), to: instant("s50") },
        law: { type: "force", at: frameOf("rack", "hand"), in: { type: "world" }, force: { x: 5, y: 0, z: 0 } },
      }],
    });
    assert.deepEqual(pushed.untested.filter(balance).map(({ interval }) => interval), [{ start: 40, end: 50 }]);
    const read = pushed.answers.supports.flatMap(({ parts = [] }) => parts);
    assert.ok(read.length > 0 && read.every(({ start, end }) => end <= 40 || start >= 50));
  });

  test("a force that is given counts, and another one asks for another look", (): void => {
    const pushes: IAutoMovieStagingStatement = {
      type: "influence", id: "pushes", when: { type: "interval", from: instant("s40"), to: instant("s50") },
      law: { type: "force", at: frameOf("rack", "hand"), in: { type: "world" }, force: { x: 5, y: 0, z: 0 } },
    };
    // The place that is pressed goes aside by the moment over the weight of 20 kilograms: 0.051 m and 0.204 m of 0.1 m.
    const look = (push: number, last: ILast | null = null): IStand => stand({ out: 0, statements: [pushes], push, last });
    const [weak, strong] = [look(10), look(40)];
    assert.deepEqual([weak.violations.filter(balance).length, weak.untested.filter(balance).length], [0, 0]);
    const [found, ...others] = strong.violations.filter(balance);
    assert.ok(found !== undefined && others.length === 0 && strong.untested.filter(balance).length === 0);
    assert.deepEqual(found.interval, { start: 40, end: 50 });
    assert.ok(Math.abs(found.remains.value - (0.1 - 40 / (20 * 9.81))) <= 0.005);
    assert.deepEqual(look(40, weak.look).look.checked, strong.look.checked);
    assert.deepEqual(look(10, strong.look).look.checked, weak.look.checked);
    assert.equal(look(10, { ...weak.look, checked: strong.look.checked }).violations.filter(balance).length, 1);
  });

  test("a force on one body leaves the other ones that are borne with it untested where they are pushed", (): void => {
    const pushes: IAutoMovieStagingStatement = {
      type: "influence", id: "pushes", when: { type: "interval", from: instant("s40"), to: instant("s50") },
      law: { type: "force", at: frameOf("load", "side"), in: { type: "world" }, force: { x: 5, y: 0, z: 0 } },
    };
    // The entry is that of the rack. The influence is on what it carries.
    const other = stand({ out: 0, load: 1, statements: [pushes], push: 10 });
    assert.deepEqual(other.untested.filter(balance).map(({ interval }) => interval), [{ start: 40, end: 50 }]);
  });

  test("what a simulation holds adds no weight of its own and is not asked for its balance", (): void => {
    // The box would turn the rack over. A simulation holds it, and its pull comes as a force or not at all.
    assert.notEqual(fault({ out: 0.15, load: 20 }), undefined);
    assert.equal(fault({ out: 0.15, load: 20, loose: { bodies: [2], relations: ["carries"] } }), undefined);
    // The mass of a rack that moves by itself lies beyond its edge, and that is the business of the simulation.
    const { violations, untested, answers } = stand({ out: 0.4, loose: { bodies: [1], relations: ["stands"] } });
    assert.deepEqual([violations.filter(balance).length, untested.filter(balance).length, answers.supports.length], [0, 0, 0]);
  });

  test("a mass that moves otherwise is looked at again, and one that does not keeps its answer", (): void => {
    const [still, falls] = [stand({ out: 0.15, load: 1 }), stand({ out: 0.4, load: 1 })];
    assert.deepEqual([still.violations.filter(balance).length, falls.violations.filter(balance).length], [0, 1]);
    assert.deepEqual(stand({ out: 0.4, load: 1, last: still.look }).look.checked, falls.look.checked);
    assert.deepEqual(stand({ out: 0.15, load: 1, last: falls.look }).look.checked, still.look.checked);
    assert.equal(fault({ out: 0.4, load: 1, last: { ...falls.look, checked: still.look.checked } }), undefined);
  });
});

describe("Where a speed changes at once", (): void => {
  const jumps = (stood: Omit<IStood, "out">): readonly IMiss[] =>
    missesOf(stand({ out: 0, ...stood })).filter(({ of }) => of.type === "limit" && of.field === "jump");

  test("a jump that nothing explains is told once, with its size", (): void => {
    const [found, ...others] = jumps({ kink: { second: 25, speed: 0.02 } });
    assert.ok(found !== undefined && others.length === 0 && found.of.type === "limit");
    assert.deepEqual([found.of.part, found.remains.unit, found.interval, found.worst], ["slide-0", "m/s", { start: 25, end: 25 }, 25]);
    assert.ok(Math.abs(found.remains.value - 0.02) < 1e-12 && Math.abs(found.weight - 4) < 1e-9);
    assert.deepEqual([found.cells.first, [...found.cells.weights]], [1500, [found.weight]]);
    assert.deepEqual(found.reads.map(({ body, root, coordinates }) => [body, root, [...coordinates]]), [[1, false, [0]]]);
  });

  test("a rate that differs by less than the tolerance for each second does not jump", (): void => {
    assert.equal(jumps({ kink: { second: 25, speed: 0.0049 } }).length, 0);
    assert.equal(jumps({ kink: { second: 25, speed: 0.0051 } }).length, 1);
  });

  test("an arm on a fixed base is asked like any other one, and a blow that the movement brings explains it", (): void => {
    const kink = { second: 25, speed: 0.02 };
    for (const fixed of [true, false]) {
      assert.deepEqual(jumps({ fixed, kink }).map(({ of }) => of.type === "limit" && of.part), ["slide-0"]);
      assert.equal(jumps({ fixed, kink, blows: [{ second: 25, bodies: [1] }] }).length, 0);
      assert.equal(jumps({ fixed, kink, blows: [{ second: 30, bodies: [1] }] }).length, 1);
    }
    // It goes on through what hangs on the arm, and a later look without it tests the jump again.
    const struck = stand({ out: 0, load: 1, kink, blows: [{ second: 25, bodies: [2] }] });
    assert.equal(struck.violations.filter(({ of }) => of.type === "limit" && of.field === "jump").length, 0);
    assert.equal(jumps({ load: 1, kink, last: struck.look }).length, 1);
  });

  test("a joint that moves by its own law may change its speed at once", (): void => {
    const rig: IAutoMovieRig = { ...rack(2), loose: [{ type: "joints", id: "hangs", joints: ["slide-0"] }] };
    assert.equal(jumps({ rig: rack(2), kink: { second: 25, speed: 0.02 } }).length, 1);
    assert.equal(jumps({ rig, kink: { second: 25, speed: 0.02 } }).length, 0);
  });

  test("what meets or parts at that second explains it, also through what a body carries", (): void => {
    assert.equal(jumps({ kink: { second: 25, speed: 0.02 }, leaves: "s25" }).length, 0);
    assert.equal(jumps({ kink: { second: 25, speed: 0.02 }, leaves: "s30" }).length, 1);
    // Something takes the load at that second, and the load hangs on the arm. Only a blow goes on through the load.
    const taken = (begin: Pick<IAutoMovieStagingRelation, "begin">): IAutoMovieStagingStatement => ({
      type: "relation", id: "takes", meet: "frames", a: frameOf("ground", "top"), b: frameOf("load", "side"),
      hold: { x: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      during: { type: "interval", from: instant("s25"), to: null }, ...begin,
    });
    assert.equal(jumps({ kink: { second: 25, speed: 0.02 }, load: 1 }).length, 1);
    assert.equal(jumps({ kink: { second: 25, speed: 0.02 }, load: 1, statements: [taken({})] }).length, 1);
    assert.equal(jumps({ kink: { second: 25, speed: 0.02 }, load: 1, statements: [taken({ begin: { speed: 1, over: 0 } })] }).length, 0);
  });
});

describe("What is asked between two frames", (): void => {
  type IOwn = Pick<IChecked, "violations" | "untested">;
  const of = (id: string, { violations, untested }: IOwn): IOwn => {
    const own = (one: { readonly of: IAutoMovieStagingOpponent }): boolean => one.of.type === "statement" && one.of.statement.path.at(-1) === id;
    return { violations: violations.filter(own), untested: untested.filter(own) };
  };
  /** The arm goes 0.4 m out, so its distance passes a value at two known seconds. */
  const passes = (value: number): number => 30 - 60 * Math.sqrt(0.25 - value / 1.6);

  test("a distance is missed up to the second at which it is reached", (): void => {
    const reach = (least: number): IOwn => of("reaches", stand({
      out: 0.4,
      statements: [{
        type: "goal", id: "reaches", when: { type: "interval", from: instant("s20"), to: instant("s40") },
        aim: { type: "measure", measure: { type: "distance", from: frameOf("ground", "top"), to: frameOf("rack", "hand"), along: { x: 1, y: 0, z: 0 } }, within: { least } },
      }],
    }));
    const met = reach(0.35);
    assert.deepEqual([met.violations.length, met.untested.length], [0, 0]);
    assertCells(missesOf(stand({
      out: 0.4,
      statements: [{
        type: "goal", id: "reaches", when: { type: "interval", from: instant("s20"), to: instant("s40") },
        aim: { type: "measure", measure: { type: "distance", from: frameOf("ground", "top"), to: frameOf("rack", "hand"), along: { x: 1, y: 0, z: 0 } }, within: { least: 0.39 } },
      }],
    })).filter((one) => one.of.type === "statement"));
    const { violations: [before, behind, ...others] } = reach(0.39);
    assert.ok(before !== undefined && behind !== undefined && others.length === 0);
    // A miss reaches to the next reading that holds, which is one step of the pictures away at most.
    assert.ok(before.interval.start === 20 && behind.interval.end === 40);
    for (const beyond of [before.interval.end - passes(0.385), 60 - passes(0.385) - behind.interval.start])
      assert.ok(beyond >= -1e-6 && beyond <= AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-6, `${beyond}`);
    assert.ok(before.worst === 20 && Math.abs(before.remains.value - (0.4 * (80 / 90) - 0.39)) < 1e-6);
  });

  test("a wish for a place is met at its second alone, and what is missing is told where it is not", (): void => {
    const hold: IAutoMovieDirections = { x: { type: "held", value: 0.4 }, y: { type: "held", value: 1 } };
    const at = (second: number): IChecked => stand({
      out: 0.4,
      statements: [{
        type: "goal", id: "takes", when: { type: "moment", at: instant(`s${second}`) }, aim: { type: "frame", in: { type: "world" }, frame: frameOf("rack", "hand"), hold },
      }],
    });
    const met = of("takes", at(30));
    assert.deepEqual([met.violations.length, met.untested.length], [0, 0]);
    const early = at(20);
    const [found, ...others] = of("takes", early).violations;
    assert.ok(found !== undefined && others.length === 0);
    assert.deepEqual(found.interval, { start: 20, end: 20 });
    assert.ok(Math.abs(found.remains.value - 0.4 * (80 / 90 - 1)) < 1e-9);
    assert.deepEqual(early.spans.flatMap(({ unknowns }) => unknowns.map(({ body, coordinates }) => [body, [...coordinates]])), [[1, [0]]]);
  });

  test("a foot that lifts off while it is said to stand is found", (): void => {
    const { violations: [found, ...others] } = of("stands", stand({ out: 0, rises: 0.02 }));
    assert.ok(found !== undefined && others.length === 0);
    // It passes the tolerance of 5 mm where the parabola is a quarter of its height.
    const lifts: number = 30 - 60 * Math.sqrt(0.25 - 0.25 / 4);
    assert.ok(found.interval.start <= lifts + 1e-3 && found.interval.start > lifts - 0.5);
    assert.ok(found.interval.end >= 60 - lifts - 1e-3 && found.interval.end < 60 - lifts + 0.5);
    assert.ok(Math.abs(Math.abs(found.remains.value) - 0.02) < 1e-3);
    assert.equal(of("stands", stand({ out: 0, rises: 0.004 })).violations.length, 0);
  });

  const during = (from: number, to: number): IAutoMovieStagingInterval => ({ type: "interval", from: instant(`s${from}`), to: instant(`s${to}`) });
  const hand: IAutoMovieFrameReference = frameOf("rack", "hand");
  const OPEN: IAutoMovieDirections = { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
  /** The arm goes 0.4 m out, so it has a speed at a second and passes a speed at one. */
  const speedAt = (second: number): number => (1.6 / 60) * (1 - second / 30);
  const passesSpeed = (speed: number): number => 30 * (1 - (speed * 60) / 1.6);
  const only = (asked: IAutoMovieStagingStatement, more: Partial<IStood> = {}): IOwn =>
    of((asked as { readonly id: string }).id, stand({ out: 0.4, ...more, statements: [asked] }));
  const near = (value: number, wanted: number, tolerance: number): void => assert.ok(Math.abs(value - wanted) <= tolerance, `${value} is not ${wanted}`);

  test("a wanted speed is compared at its second and over a time", (): void => {
    const speed = (when: Extract<IAutoMovieStagingStatement, { readonly type: "goal" }>["when"], x: number, speedTolerance: number): IOwn => only({
      type: "goal", id: "runs", when, aim: { type: "frame", in: { type: "world" }, frame: hand, hold: OPEN, velocity: { linear: { x, y: 0, z: 0 } }, speedTolerance },
    });
    const at20 = { type: "moment", at: instant("s20") } as const;
    assert.deepEqual([speed(at20, speedAt(20), 1e-6).violations.length, speed(at20, speedAt(20), 1e-6).untested.length], [0, 0]);
    const [missed] = speed(at20, 0, 1e-3).violations;
    assert.ok(missed !== undefined && missed.remains.unit === "m/s");
    near(missed.remains.value, speedAt(20), 1e-9);
    // It slows down to 0 at 30 seconds and is as fast the other way at 40.
    const { violations: [before, behind, ...others], untested } = speed(during(20, 40), 0, 0.005);
    assert.ok(before !== undefined && behind !== undefined && others.length === 0 && untested.length === 0);
    near(before.interval.end, passesSpeed(0.005), AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-6);
    near(behind.interval.start, passesSpeed(-0.005), AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-6);
  });

  test("a turning speed is compared in degrees", (): void => {
    const spin = (z: number): IOwn => only({
      type: "goal", id: "spins", when: { type: "moment", at: instant("s6") },
      aim: { type: "frame", in: { type: "world" }, frame: hand, hold: OPEN, velocity: { angular: { x: 0, y: 0, z } }, turnTolerance: 1 },
    }, { turns: 1 });
    assert.equal(spin(60).violations.length, 0);
    near(spin(0).violations[0]!.remains.value, 60, 0.1);
  });

  test("the change of a distance and that of a coordinate are missed from the same second on", (): void => {
    const measures = [
      { type: "distance", from: frameOf("ground", "top"), to: hand, along: { x: 1, y: 0, z: 0 } },
      { type: "coordinate", coordinate: { body: "rack", of: "slide-0" } },
    ] as const;
    for (const measure of measures) {
      const { violations: [found, ...others], untested } = only({
        type: "goal", id: "keeps", when: during(20, 25), aim: { type: "measure", measure: { type: "rate", of: measure }, within: { least: 0.005 }, tolerance: 1e-4 },
      });
      assert.ok(found !== undefined && others.length === 0 && untested.length === 0);
      // The rate of a coordinate is a cubic and told exactly. That of a distance is read at the steps of the pictures.
      near(found.interval.start, passesSpeed(0.0049), measure.type === "distance" ? AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-6 : 1e-6);
      assert.equal(found.interval.end, 25);
      near(found.remains.value, speedAt(25) - 0.005, 1e-9);
    }
  });

  test("a comfort is missed between the seconds at which its cost passes the bound, and a power asks nothing", (): void => {
    const plain: IAutoMovieRig = rack(1);
    const rig: IAutoMovieRig = {
      ...plain,
      joints: plain.joints!.map((joint) => (joint.motion.type !== "axes" ? joint : {
        ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, comfort: { type: "square" as const, below: 1, above: 1 } })) },
      })),
    };
    const wish = (measure: IAutoMovieStagingAimMeasure["measure"], most: number): IOwn => only({
      type: "goal", id: "eases", when: during(20, 40), aim: { type: "measure", measure, within: { most }, tolerance: 0.001 },
    }, { rig });
    // The cost is the square of the metres that the arm is out, 0.16 at its farthest.
    const met = wish({ type: "comfort", body: "rack" }, 0.17);
    assert.deepEqual([met.violations.length, met.untested.length], [0, 0]);
    const { violations: [found, ...others], untested } = wish({ type: "comfort", body: "rack" }, 0.15);
    assert.ok(found !== undefined && others.length === 0 && untested.length === 0);
    const second: number = passes(Math.sqrt(0.151));
    near(found.interval.start, second, 0.01);
    near(found.interval.end, 60 - second, 0.01);
    assert.ok(found.remains.value > 0.001 && found.remains.value <= 0.01 + 1e-9);
    const power = wish({ type: "power", body: "rack" }, 1e-6);
    assert.deepEqual([power.violations.length, power.untested.length], [0, 0]);
  });

  test("a coordinate that shall change at one rate is compared behind its ramp", (): void => {
    const turns = (pace: Extract<IAutoMovieStagingStatement, { readonly type: "path" }>["pace"]): IOwn => only({
      type: "path", id: "feeds", during: during(20, 30), course: { type: "rate", coordinate: { body: "rack", of: "slide-0" }, rate: 0.005 }, pace,
      tolerance: { distance: 1e-4 },
    });
    const { violations: [before, behind, ...others] } = turns({ type: "even", ramp: 1 });
    assert.ok(before !== undefined && behind !== undefined && others.length === 0);
    assert.deepEqual([before.interval.start, behind.interval.end], [21, 29]);
    near(before.interval.end, passesSpeed(0.0051), 1e-6);
    near(behind.interval.start, passesSpeed(0.0049), 1e-6);
    // A rate has no end to come to, so every other pace asks for it over the whole time.
    for (const pace of [{ type: "keyed" }, { type: "eased" }, { type: "fastest" }, { type: "damped", frequency: 1 }, { type: "even", ramp: 0 }] as const) {
      const { violations: [early, late, ...more], untested } = turns(pace);
      assert.ok(early !== undefined && late !== undefined && more.length === 0 && untested.length === 0);
      assert.deepEqual([early.interval.start, late.interval.end], [20, 30]);
      near(early.interval.end, passesSpeed(0.0051), 1e-6);
      near(late.interval.start, passesSpeed(0.0049), 1e-6);
    }
  });

  test("a lock keeps the value of its begin", (): void => {
    const lock = (more: Partial<Extract<IAutoMovieStagingStatement, { readonly type: "lock" }>> = {}, opened?: readonly IAutoMovieMotionInterval[]): IOwn =>
      only({ type: "lock", id: "stays", during: during(20, 40), coordinates: [{ body: "rack", of: "slide-0" }], ...more }, opened === undefined ? {} : { opened: { stays: opened } });
    const { violations: [found, ...others] } = lock();
    assert.ok(found !== undefined && others.length === 0);
    near(found.worst, 30, 1e-6);
    near(found.remains.value, 0.4 / 9, 1e-9);
    near(found.interval.start, passes(0.4 * (8 / 9) + 0.005), 1e-6);
    const met = { while: { type: "within", measure: { type: "coordinate", coordinate: { body: "rack", of: "slide-0" } }, within: { least: 0 } } } as const;
    const some = lock(met);
    assert.deepEqual([some.violations.length, some.untested.length], [0, 1]);
    // One whose condition is never met holds nothing. Each time in which it is met keeps the value of its own begin.
    const never = lock(met, []);
    assert.deepEqual([never.violations.length, never.untested.length], [0, 0]);
    const whole = lock(met, [{ start: 20, end: Infinity }]);
    assert.deepEqual(whole.violations.map(({ worst, interval, remains }) => [worst, interval, remains.value]), [[found.worst, found.interval, found.remains.value]]);
    const parts = lock(met, [{ start: 0, end: 21 }, { start: 30, end: 40 }]);
    assert.equal(parts.untested.length, 0);
    assert.ok(parts.violations.length > 0 && parts.violations.every(({ interval }) => interval.end <= 21 || interval.start > 30));
    near(parts.violations.at(-1)!.remains.value, -0.4 / 9, 1e-9);
  });

  test("a frame that leaves its way, or that an addition did not move, is found", (): void => {
    const way = (aside: number): IAutoMovieStagedCurve => curve("place", [there(0.4), [1, 0, 0, 0], [aside, 0, 0, 0]]);
    const asked: readonly IAutoMovieStagingStatement[] = [
      {
        type: "path", id: "draws", during: during(20, 40), pace: { type: "even", ramp: 0 },
        course: { type: "points", frame: hand, in: { type: "world" }, points: [{ place: { x: 0.4, y: 1, z: 0 } }], attitude: { type: "free" } },
      },
      {
        type: "addition", id: "draws", during: during(20, 40), ramp: 0, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
        on: [{ type: "frame", frame: hand, in: { type: "world" }, move: { x: 0, y: 0, z: 0.02 } }],
      },
    ];
    for (const one of asked) {
      const checked = stand({ out: 0.4, statements: [one], wanted: [{ id: "draws", place: way(0) }] });
      const statement = checked.staging.statements.findIndex(({ statement }) => statement.id === "draws");
      assert.ok(statement >= 0);
      const answers = checked.answers.requirements.filter(({ asked }) => asked?.name.startsWith(`${statement}/`));
      assert.ok(answers.length > 0);
      for (const answer of answers) {
        assert.deepEqual(answer.asked!.interval, { start: 20, end: 40 });
        assert.deepEqual([answer.violations, answer.untested], [[], []]);
      }
      const met = of("draws", checked);
      assert.deepEqual([met.violations.length, met.untested.length], [0, 0]);
      const { violations: [found, ...others] } = only(one, { wanted: [{ id: "draws", place: way(0.02) }] });
      assert.ok(found !== undefined && others.length === 0);
      assert.deepEqual(found.interval, { start: 20, end: 40 });
      near(Math.abs(found.remains.value), 0.02, 1e-9);
      // Nobody told where it has to be, so it never counts as met.
      const open = only(one);
      assert.deepEqual([open.violations.length, open.untested.length], [0, 1]);
    }
    // Another addition on the same frame is met by the place that the first one has.
    const [, addition] = asked;
    const both = stand({ out: 0.4, statements: [addition!, { ...addition!, id: "beside" } as IAutoMovieStagingStatement], wanted: [{ id: "draws", place: way(0) }] });
    assert.deepEqual([of("beside", both).violations.length, of("beside", both).untested.length], [0, 0]);
  });

  test("the span of a violated declared way seeds its bend seconds", (): void => {
    const path: IAutoMovieStagingStatement = {
      type: "path", id: "draws", during: during(20, 40), pace: { type: "fastest" },
      course: {
        type: "points", frame: hand, in: { type: "world" }, attitude: { type: "free" },
        points: [{ place: { x: 0, y: 1, z: 0 } }, { place: { x: 0.2, y: 1, z: 0 }, corner: true }, { place: { x: 0.4, y: 1, z: 0.2 } }],
      },
    };
    const withBends = stand({
      out: 0,
      statements: [path],
      wanted: [{ id: "draws", place: curve("place", [[0.02, 0, 0, 0], [1, 0, 0, 0], [0.02, 0, 0, 0]]), bends: Float64Array.of(25, 33) }],
    });
    assert.equal(withBends.spans.length, 1);
    assert.deepEqual([...withBends.spans[0]!.seconds], [20, 25, 33, 40]);

    // Without explicit bends, a corner halt (v = 0, a != 0) on the wanted curve is still seeded.
    const cornerCurve: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(20, 28, 40),
      coefficients: Float64Array.of(
        // [20, 28]: x moves 0 -> 0.2 with zero end rates, y = 1, z = 0.02
        0, 0, (3 * 0.2) / 64, (-2 * 0.2) / 512,
        1, 0, 0, 0,
        0.02, 0, 0, 0,
        // [28, 40]: x stays 0.2, y = 1, z moves 0.02 -> 0.22 with zero end rates
        0.2, 0, 0, 0,
        1, 0, 0, 0,
        0.02, 0, (3 * 0.2) / 144, (-2 * 0.2) / 1728,
      ),
    };
    const inferred = stand({
      out: 0,
      statements: [path],
      wanted: [{ id: "draws", place: cornerCurve }],
    });
    assert.equal(inferred.spans.length, 1);
    assert.deepEqual([...inferred.spans[0]!.seconds], [20, 28, 40]);
  });

  test("the speeds with which two frames meet and part are read outside of their relation", (): void => {
    const touch = (begins: number, ends: number): IOwn => of("lands", stand({
      out: 0, rises: 0.4,
      statements: [{
        type: "relation", id: "lands", meet: "frames", a: frameOf("ground", "top"), b: frameOf("rack", "under"), during: during(35, 50),
        hold: { ...OPEN, y: { type: "bounded", least: 0, most: 1 } },
        begin: { over: 0, speed: begins, speedTolerance: 1e-4 }, end: { over: 0, speed: ends, speedTolerance: 1e-4 },
      }],
    }));
    // The root sinks behind 30 seconds, so it closes in at the begin and does not part at the end.
    const { violations: [parts, ...others], untested } = touch(-speedAt(35), 0);
    assert.ok(parts !== undefined && others.length === 0 && untested.length === 0);
    assert.deepEqual(parts.interval, { start: 50, end: 50 });
    near(parts.remains.value, speedAt(50), 1e-9);
    const [meets] = touch(0.02, 0).violations;
    assert.deepEqual(meets!.interval, { start: 35, end: 35 });
    near(meets!.remains.value, speedAt(35) + 0.02, 1e-9);
  });

  test("a wheel that rolls keeps its place, and one that slides is found with its way", (): void => {
    const radius: number = 0.3;
    const free = { type: "open" } as const;
    /** An axle that goes 1.5 m and back, whose hub turns by a share of that way. */
    const roll = (share: number): IChecked => {
      const start = { in: { type: "world" as const }, place: { position: { x: 0, y: radius, z: 0 }, rotation: HERE.rotation } };
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
        type: "staging", id: "rolls", tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: instant("s60"),
        bodies: [
          { id: "ground", rig: GROUND_RIG, fixed: true, start: { in: { type: "world" }, place: HERE } },
          { id: "cart", rig: drawWheel({ kind: "cylinder", radius }), start },
        ],
        statements: [
          ...[0, 60].map((second): IAutoMovieStagingStatement => ({ type: "instant", id: `s${second}`, at: { type: "second", second } })),
          {
            type: "relation", id: "rolls", meet: "surfaces", hold: { turnX: free, turnY: free, turnZ: free }, a: frameOf("ground", "top"), b: frameOf("cart", "tread"),
            during: { type: "interval", from: instant("s0"), to: null },
          },
        ],
      }));
      const interval: IAutoMovieMotionInterval = { start: 0, end: 60 };
      const none: readonly number[] = [0, 0, 0, 0];
      const upright: IAutoMovieStagedCurve = curve("attitude", [none, none, none, [1, 0, 0, 0]]);
      return acceptStaged(AutoMovieKinematicsBaseChecking.check({
        staging, schedule: cutStaged(staging, 60), reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), masses: [], clearances: [], interval, last: null, wanted: [],
        pieces: [
          { body: 0, interval, holder: -1, place: curve("place", [none, none, none]), attitude: upright, still: new Float64Array(0), coordinates: [] },
          {
            body: 1, interval, holder: -1, place: curve("place", [there(1.5), [radius, 0, 0, 0], none]), attitude: upright, still: new Float64Array(1),
            coordinates: [curve("scalar", [there((-1.5 * share * 180) / Math.PI / radius)])],
          },
        ],
      }));
    };
    // Nobody states the mass of the wheel, so its balance stays open and is not asked here.
    const { violations, untested } = of("rolls", roll(1));
    assert.deepEqual([violations.length, untested.length], [0, 0]);
    // It lacks a hundredth of 1.5 m at 30 seconds, and the tolerance where the parabola passes it.
    const [slides, ...others] = of("rolls", roll(0.99)).violations;
    assert.ok(slides !== undefined && others.length === 0);
    const passes: number = 30 * (1 - Math.sqrt(1 - 0.005 / 0.015));
    near(slides.interval.start, passes, 0.05);
    near(slides.interval.end, 60 - passes, 0.05);
    near(Math.abs(slides.remains.value), 0.015, 1e-3);
  });

  test("whole turns are counted since nothing held the body", (): void => {
    const turned = (turns: number, count: number): IOwn => only({
      type: "goal", id: "flips", when: { type: "moment", at: instant("s6") },
      aim: { type: "frame", in: { type: "world" }, frame: hand, hold: OPEN, turns: { axis: { x: 0, y: 0, z: 1 }, count } },
    }, { turns });
    assert.deepEqual([turned(2.25, 2).violations.length, turned(2.25, 2).untested.length], [0, 0]);
    near(turned(2.25, 1).violations[0]!.remains.value, 270, 0.1);
    near(turned(2.25, -2).violations[0]!.remains.value, 1350, 0.1);
    // Something bears it all the time, so nobody knows from where the turns count.
    const { violations, untested } = turned(0, 1);
    assert.deepEqual([violations.length, untested.length], [0, 1]);
  });

  test("a ring that opens is found with its amount, and it opens the joints of both ways", (): void => {
    const ring = (out: number): IChecked => stand({ out, rig: { ...rack(2), couplings: [{ type: "loop", id: "ring", a: "arm-0", b: "arm-1", hold: {} }] } });
    const own = ({ of: named }: { readonly of: IAutoMovieStagingOpponent }): boolean => named.type === "limit" && named.part === "ring";
    const closed = ring(0.004);
    const ringAnswer = closed.answers.requirements.find(({ asked }) => asked?.name.startsWith("rack/ring/"));
    assert.ok(ringAnswer !== undefined);
    assert.deepEqual(ringAnswer.asked!.interval, { start: 0, end: 60 });
    assert.deepEqual([ringAnswer.violations, ringAnswer.untested], [[], []]);
    assert.deepEqual([closed.violations.filter(own).length, closed.untested.filter(own).length], [0, 0]);
    const open = ring(0.1);
    const [found, ...others] = open.violations.filter(own);
    assert.ok(found !== undefined && others.length === 0);
    near(Math.abs(found.remains.value), 0.1, 0.002);
    near(found.interval.start, 30 - 60 * Math.sqrt(0.25 - 0.005 / 0.4), 0.01);
    assert.deepEqual(open.spans.flatMap(({ unknowns }) => unknowns.map(({ body, root, coordinates }) => [body, root, [...coordinates]])), [[1, false, [0, 1]]]);
  });
});

describe("A base that knows only the flat ground", (): void => {
  /** Stand for 60 seconds with a swinging arm, where a board lies under the right foot from 20 to 40 seconds. */
  const step = (height: number): IChecked & Pick<IProps, "staging"> => {
    const placed = (y: number): IAutoMovieRigidTransform => ({ position: { x: 0, y, z: 0 }, rotation: HERE.rotation });
    const start = (y: number) => ({ in: { type: "world" as const }, place: placed(y) });
    const bears = (id: string, ground: string, sole: string, from: string, to: string): IAutoMovieStagingStatement => ({
      type: "relation", id, meet: "surfaces", hold: {}, a: frameOf(ground, "top"), b: frameOf("walker", sole),
      during: { type: "interval", from: instant(from), to: instant(to) },
    });
    // Without weight there is no balance, so only the contacts are asked.
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      type: "staging", id: "steps", tolerance: { distance: 0.005, angle: 0.5, time: 0.001 }, gravity: { x: 0, y: 0, z: 0 }, clearance: null, end: instant("s60"),
      bodies: [
        { id: "ground", rig: GROUND_RIG, fixed: true, start: start(0) },
        { id: "board", rig: GROUND_RIG, fixed: true, start: start(height) },
        { id: "walker", rig: TWO_LEGGED_RIG, start: start(1.42) },
      ],
      statements: [
        ...[0, 20, 40, 60].map((second): IAutoMovieStagingStatement => ({ type: "instant", id: `s${second}`, at: { type: "second", second } })),
        {
          type: "base", id: "flat", body: "walker", during: { type: "interval", from: instant("s0"), to: instant("s60") }, pace: { type: "keyed" },
          keys: [[0, 0], [20, 30], [60, -10]].map(([second, value]) => ({ at: instant(`s${second}`), values: [{ of: "upper-arm", axis: "x", value: value! }] })),
          root: { in: { type: "world" }, keys: [0, 60].map((second) => ({ at: instant(`s${second}`), place: placed(1.42) })) },
        },
        bears("left", "ground", "left-sole", "s0", "s60"),
        bears("right", "board", "right-sole", "s20", "s40"),
      ],
    }));
    const schedule: IAutoMovieResolvedSchedule = cutStaged(staging, 60);
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] }));
    return {
      ...acceptStaged(AutoMovieKinematicsBaseChecking.check({
        staging, schedule, reads, pieces, masses: [], clearances: [], wanted: [], interval: { start: 0, end: 60 }, last: null,
      })),
      staging,
    };
  };

  test("a board under one foot opens that leg alone, however high it is", (): void => {
    assert.deepEqual([step(0).violations.length, step(0).spans.length], [0, 0]);
    const spans: readonly IAutoMovieResolvedSpan[] = [0.01, 0.02, 0.04, 0.12, 0.3].map((height) => {
      const { violations: [found, ...others], spans: [span, ...more], staging } = step(height);
      assert.ok(found !== undefined && span !== undefined && others.length + more.length === 0);
      assert.deepEqual(found.interval, { start: 20, end: 40 });
      assert.ok(Math.abs(Math.abs(found.remains.value) - height) < 1e-6);
      assert.equal(span.unknowns.length, 1);
      const { body, root, coordinates } = span.unknowns[0]!;
      assert.deepEqual([staging.bodies[body]!.id, root], ["walker", false]);
      assert.deepEqual(
        [...coordinates],
        [...staging.bodies[body]!.rig.coordinates.entries()].filter(([, { of }]) => of.startsWith("right-")).map(([number]) => number),
      );
      return span;
    });
    for (const { interval, statements } of spans) assert.deepEqual([interval, statements], [spans[0]!.interval, spans[0]!.statements]);
  });
});

describe("What a ball bounds together", (): void => {
  const [across, along, twist]: readonly Name[] = [{ of: "upper-arm", axis: "x" }, { of: "upper-arm", axis: "y" }, { of: "upper-arm", axis: "twist" }];
  /** Go from rest at 20 seconds to some values at 30 and back until 40. */
  const swing = (values: readonly (readonly [Name, number])[], rig: IAutoMovieRig = TWO_LEGGED_RIG): IChecked => {
    const keys = [[20, 0], [30, 1], [40, 0]].map(([second, share]) => [second!, values.map(([name, value]) => ({ ...name, value: share! * value, rate: 0 }))] as const);
    const staged = stageBases([rig], [[]], [{ from: 0, to: 60, keys }], 60);
    const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...staged, carried: [] }));
    return acceptStaged(AutoMovieKinematicsBaseChecking.check({ ...staged, pieces, masses: [], clearances: [], wanted: [], interval: { start: 0, end: 60 }, last: null }));
  };
  const field = ({ of }: { readonly of: IAutoMovieStagingOpponent }): string | null => (of.type === "limit" ? of.field : null);

  test("two swings inside of their ranges leave the ellipse of both", (): void => {
    const inside = swing([[across!, 96], [along!, 48]]);
    assert.equal(inside.violations.length, 0);
    const ellipse = inside.answers.requirements.find(({ asked }) => asked?.name.endsWith("/upper-arm/swing"));
    assert.ok(ellipse !== undefined);
    assert.deepEqual(ellipse.asked!.interval, { start: 0, end: 60 });
    assert.deepEqual(ellipse.untested, []);
    assert.ok(ellipse.parts?.some(({ start }) => start === 20));
    assert.ok(ellipse.parts?.some(({ end }) => end === 40));
    const { violations: [found, ...others], spans } = swing([[across!, 128], [along!, 64]]);
    assert.ok(found !== undefined && others.length === 0 && field(found) === "swing");
    assert.ok(Math.abs(found.worst - 30) < 0.002 && Math.abs(found.remains.value - 0.28) < 1e-6);
    // Both go the share 3 u^2 - 2 u^3 of their way, up to the border whose half-angles have their allowance.
    const u: number = (found.interval.start - 20) / 10;
    const x = 128 / (160 + PAST);
    const y = 64 / (80 + PAST);
    const share = 3 * u * u - 2 * u * u * u;
    assert.ok(Math.abs((x * x + y * y) * share * share - 1) < 1e-3);
    assert.equal(spans[0]!.unknowns[0]!.coordinates.length, 2);
  });

  test("a swing beyond its own range is named by that range alone", (): void => {
    assert.deepEqual(swing([[across!, 165], [along!, 0]]).violations.map(field), ["range"]);
    // With the other swing beside it the ellipse is left first, and ends where the range names the miss.
    const { violations } = swing([[across!, 165], [along!, 40]]);
    const [range, ...swings] = [violations.find((one) => field(one) === "range")!, ...violations.filter((one) => field(one) === "swing")];
    assert.deepEqual([violations.length, swings.length], [3, 2]);
    assert.ok(Math.abs(swings[0]!.interval.end - range.interval.start) < 1e-9 && Math.abs(swings[1]!.interval.start - range.interval.end) < 1e-9);
  });

  test("a measured border stands in place of the ellipse, beside the ranges", (): void => {
    const rig: IAutoMovieRig = {
      ...TWO_LEGGED_RIG,
      joints: TWO_LEGGED_RIG.joints!.map((joint) => (joint.child === "upper-arm" && joint.motion.type === "ball"
        ? { ...joint, motion: { ...joint.motion, border: { pole: joint.motion.axis, from: joint.motion.side, rows: [{ at: 0, most: 50 }] } } } : joint)),
    };
    assert.equal(swing([[across!, 40], [along!, 24]], rig).violations.length, 0);
    // 36 and 48 lean by 60 degrees, a fifth beyond the border and well inside of the ellipse.
    const { violations: [found, ...others], spans } = swing([[across!, 36], [along!, 48]], rig);
    assert.ok(found !== undefined && others.length === 0 && field(found) === "border");
    assert.ok(Math.abs(found.worst - 30) < 0.01 && Math.abs(found.remains.value - 0.2) < 1e-4);
    assert.equal(spans[0]!.unknowns[0]!.coordinates.length, 2);
    // The smooth step leaves 50 degrees, passed by the allowance, at the share (50 + PAST) / 60 of the way.
    const u: number = (found.interval.start - 20) / 10;
    // It is told from the step of the pictures before, and the smooth step rises by 1.5 of its way at most.
    assert.ok(Math.abs(3 * u * u - 2 * u ** 3 - (50 + PAST) / 60) < (1.5 * AutoMovieGeometryMotionSampling.FRAME_STEP) / 10);
    assert.deepEqual(swing([[across!, 0], [along!, 90]], rig).violations.map(field).sort(), ["border", "range"]);
  });

  test("a measured border catches a turn between pictures in the check and the written motion", () => {
    const rig = drawFollowers({
      pole: { x: 0, y: 1, z: 0 }, from: { x: 0, y: 0, z: 1 }, rows: [{ at: 0, most: 40 }],
    });
    const end: number = 1 / 30;
    const range = { least: -80, most: 80 };
    const mast: IAutoMovieRig = {
      ...rig, couplings: [], links: rig.links.slice(0, 2),
      joints: rig.joints!.slice(0, 1).map((joint) => joint.motion.type === "ball"
        ? { ...joint, motion: { ...joint.motion, x: { range, rest: 0 }, y: { range, rest: 0 } } }
        : joint),
    };
    for (const peak of [40, 42]) {
      // x = peak - 32(u - 1/4)^2. Both ends and the middle are inside.
      const first = { of: "mast", axis: "x", value: peak - 2, rate: 16 / end };
      const last = { ...first, value: peak - 18, rate: -48 / end };
      const staged = stageBases([mast], [[first]], [{
        from: 0, to: end, root: [[0, TRIAL_ORIGIN], [end, TRIAL_ORIGIN]], keys: [[0, [first]], [end, [last]]],
      }], end);
      const { staging, schedule } = staged;
      const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...staged, carried: [] }));
      const { violations, spans } = acceptStaged(AutoMovieKinematicsBaseChecking.check({
        ...staged, pieces, masses: [], clearances: [], wanted: [], interval: { start: 0, end }, last: null,
      }));
      const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, loose: [], events: [] }));
      const { limits } = acceptStaged(AutoMovieKinematicsStagingReporting.report({
        staging, schedule, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
      }));
      if (peak === 40) {
        assert.deepEqual(violations, []);
        assert.deepEqual(limits, []);
        continue;
      }
      assert.deepEqual(violations.map(field), ["border"]);
      const fault = violations[0]!;
      assert.ok(Math.abs(fault.worst - end / 4) < 1e-10);
      assert.ok(Math.abs(fault.remains.value - 0.05) < 1e-10);
      assert.ok(fault.interval.start < fault.worst && fault.interval.end > fault.worst);
      assert.equal(spans[0]!.unknowns[0]!.coordinates.length, 2);
      assert.ok(limits.some(({ limit, answer }) => limit.field === "border" && answer.outcome.type === "nearest"
        && answer.interval.start <= fault.worst && fault.worst <= answer.interval.end));
    }
  });

  test("what follows a crank or a swing is tested against its law and opens its leaders", (): void => {
    const drives: readonly (readonly [string, readonly (readonly [Name, number])[], Name, number, number])[] = [
      // At a right angle the piston lies sqrt(0.15^2 - 0.05^2) - 0.2 metres before its farthest place.
      ["drive", [[{ of: "crank" }, 90]], { of: "piston" }, Math.sqrt(0.02) - 0.2, 2],
      ["lead", [[{ of: "mast", axis: "x" }, 90], [{ of: "mast", axis: "y" }, 0]], { of: "collar" }, 30, 3],
    ];
    for (const [part, leaders, follower, value, open] of drives) {
      const { violations, spans } = swing([...leaders, [follower, 1.5 * value]], drawFollowers());
      const [found] = violations.filter(({ of }) => of.type === "limit" && of.part === part);
      assert.ok(found !== undefined && Math.abs(found.remains.value - value / 2) < 0.02 * Math.abs(value));
      assert.equal(spans[0]!.unknowns[0]!.coordinates.length, open);
      const { violations: none } = swing(leaders, drawFollowers());
      assert.deepEqual(none, []);
    }
  });

  test("a twist is bounded by the swing", (): void => {
    const samples = [[0, 0, 80], [160, 0, 30], [-160, 0, 30], [0, 80, 80], [0, -80, 80]].map(([x, y, most]) => ({ x: x!, y: y!, range: { least: -most!, most: most! } }));
    const rig: IAutoMovieRig = {
      ...TWO_LEGGED_RIG,
      joints: TWO_LEGGED_RIG.joints!.map((joint) => (joint.child === "upper-arm" && joint.motion.type === "ball" ? { ...joint, motion: { ...joint.motion, twistBySwing: samples } } : joint)),
    };
    // At half of the way to the side a quarter less than at rest is left, which is 55 degrees.
    assert.equal(swing([[across!, 80], [twist!, 50]], rig).violations.length, 0);
    const { violations: [found, ...others] } = swing([[across!, 80], [twist!, 60]], rig);
    assert.ok(found !== undefined && others.length === 0 && field(found) === "twistBySwing.most");
    assert.ok(Math.abs(found.worst - 30) < 1e-6 && Math.abs(found.remains.value - 5) < 1e-9);
  });

  test("prepare shares lazy checks across repeated looks, reuses static requirements via prior, and beside matches fresh across edits and undo", (): void => {
    const keys = (peak: number) => [[20, 0], [30, peak], [40, 0]].map(([second, value]) =>
      [second!, [{ of: "upper-arm", axis: "x", value: value!, rate: 0 }]] as const);
    const stagedA = stageBases([TWO_LEGGED_RIG], [[]], [{ from: 0, to: 60, keys: keys(100) }], 60);
    const stagedB = stageBases([TWO_LEGGED_RIG], [[]], [{ from: 0, to: 60, keys: keys(170) }], 60);
    const piecesA = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...stagedA, carried: [] }));
    const piecesB = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...stagedB, carried: [] }));

    // Direct prepare() shares one IPrepared instance across repeated checks and reuses static requirements via prior.
    const preparedA = AutoMovieKinematicsBaseChecking.prepare({
      staging: stagedA.staging,
      schedule: stagedA.schedule,
      reads: stagedA.reads,
    });
    const preparedSameStage = AutoMovieKinematicsBaseChecking.prepare(
      { staging: stagedA.staging, schedule: stagedA.schedule, reads: stagedA.reads },
      preparedA,
    );
    const staticIdx = preparedA.rigs[0]!.findIndex((r) => r.independentOfSchedule === true);
    assert.ok(staticIdx >= 0);
    assert.equal(preparedSameStage.rigs[0]![staticIdx]!.requirement.test, preparedA.rigs[0]![staticIdx]!.requirement.test);
    const firstStmt = preparedA.statements.findIndex((s) => s !== null);
    assert.ok(firstStmt >= 0);
    assert.equal(preparedSameStage.statements[firstStmt]!.bodies, preparedA.statements[firstStmt]!.bodies);

    const reqA = {
      ...stagedA,
      prepared: preparedA,
      pieces: piecesA,
      masses: [],
      clearances: [],
      wanted: [],
      interval: { start: 0, end: 60 },
      last: null,
    };
    const checkedA = acceptStaged(AutoMovieKinematicsBaseChecking.check(reqA));
    assert.equal(checkedA.violations.length, 0);

    // Edit to breaching peak using `beside` matches fresh check bit-for-bit.
    const priorLook: AutoMovieKinematicsBaseChecking.ILast = {
      staging: stagedA.staging,
      schedule: stagedA.schedule,
      pieces: piecesA,
      masses: [],
      wanted: [],
      interval: { start: 0, end: 60 },
      checked: checkedA,
      before: null,
    };
    const checkedBWithBeside = acceptStaged(AutoMovieKinematicsBaseChecking.check({
      ...stagedB,
      pieces: piecesB,
      masses: [],
      clearances: [],
      wanted: [],
      interval: { start: 0, end: 60 },
      last: null,
      beside: [priorLook],
    }));
    const checkedBFresh = acceptStaged(AutoMovieKinematicsBaseChecking.check({
      ...stagedB,
      pieces: piecesB,
      masses: [],
      clearances: [],
      wanted: [],
      interval: { start: 0, end: 60 },
      last: null,
    }));
    assert.ok(checkedBFresh.violations.length > 0);
    assert.deepEqual(checkedBWithBeside.violations, checkedBFresh.violations);
    assert.deepEqual(checkedBWithBeside.spans, checkedBFresh.spans);

    // Undo back to original with `preparedA` and `beside` reproduces initial result identically.
    const restoredA = acceptStaged(AutoMovieKinematicsBaseChecking.check({
      ...reqA,
      beside: [{
        staging: stagedB.staging,
        schedule: stagedB.schedule,
        pieces: piecesB,
        masses: [],
        wanted: [],
        interval: { start: 0, end: 60 },
        checked: checkedBFresh,
        before: null,
      }],
    }));
    assert.deepEqual(restoredA.violations, checkedA.violations);
    assert.deepEqual(restoredA.spans, checkedA.spans);
  });
});
