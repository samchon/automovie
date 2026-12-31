import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingAddition,
  IAutoMovieStagingAdditionTarget,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { lineCurve } from "../internal/curve-writing/lineCurve";
import { standCurve } from "../internal/curve-writing/standCurve";
import { addLaws } from "../internal/motion-addition/addLaws";
import { drawChain } from "../internal/test/drawChain";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { placePart } from "../internal/test/placePart";
import { stateBodies } from "../internal/test/stateBodies";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { createRowRig } from "../internal/test/trial/createRowRig";
import { meetAt } from "../internal/test/trial/meetAt";
import { near } from "../internal/test/trial/near";
import { nearAll } from "../internal/test/trial/nearAll";
import { onBody } from "../internal/test/trial/onBody";
import { spanOf } from "../internal/test/trial/spanOf";
import { turnBy } from "../internal/test/trial/turnBy";
import { AutoMovieKinematicsMotionAddition } from "./AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsMotionFolding } from "./AutoMovieKinematicsMotionFolding";
import { AutoMovieKinematicsPoseJoining } from "./AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";

describe("Additions on frames over a finished movement", (): void => {
  const END: number = 4;
  const LINKS: number = 4;
  /** A chain of four links that stands bent, with an addition that lifts its tip. */
  const build = (fixed: boolean): stateBodies.IStated => {
    const sways: IAutoMovieStagingAddition = {
      type: "addition", id: "sways", ramp: 0, law: { type: "wave", period: END, sines: [{ amplitude: 1, phase: 0 }] },
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      on: [{ type: "frame", frame: { type: "body", body: "chain", frame: "tip" }, in: { type: "world" }, move: { x: 0, y: 1, z: 0 } }],
    };
    return stateBodies({
      bodies: [{
        rig: drawChain("chain", Array.from({ length: LINKS }, () => ({ length: 0.3 }))), fixed,
        values: [30, 40, -50, 60].map((value, index) => ({ of: `joint-${index + 1}`, value })),
      }],
      statements: [sways], instants: { start: 0, last: END },
    });
  };
  const LIFT: number = 0.03;
  const RAMP: number = 0.1;
  type Raised = IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]>;
  /** Lift the tip over the chain at rest, by the same height all the time unless another one is given. */
  const raise = (
    stated: stateBodies.IStated,
    held: AutoMovieKinematicsMotionAddition.IRaising["held"],
    keys: readonly number[] = [1, 2, 3],
    looks: readonly number[] = [],
    height: (second: number) => number = () => LIFT,
    speed: (second: number, side: "left" | "right") => number = () => 0,
    bounds?: AutoMovieKinematicsMotionAddition.IRaisedBounds,
  ): Raised => {
    const { staging, seconds, unknowns, pose, numbers } = stated;
    const interval: IAutoMovieMotionInterval = { start: 0, end: END };
    const fixed: boolean = staging.bodies[0]!.fixed;
    const { position, rotation } = placePart(staging, pose, "chain", "tip");
    const nothing: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return AutoMovieKinematicsMotionAddition.raise({
      staging, seconds, held,
      pieces: [{
        body: 0, interval, holder: -1,
        place: fixed ? null : standCurve("place", [0, 0, 0], interval),
        attitude: fixed ? null : standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: staging.bodies[0]!.rig.coordinates.map(() => null), still: pose.bodies[0]!.values,
      }],
      parts: [{
        interval, keys, looks, ramp: RAMP, ...(bounds && { bounds }),
        part: { statements: new Int32Array(), unknowns, after: new Int32Array() },
        costs: new Float64Array(unknowns.reduce((sum, { root, coordinates }) => sum + (root ? 6 : 0) + coordinates.length, 0)).fill(1),
        moved: (second, side) => [{
          statement: numbers.get("sways")!, target: 0, shift: true, turn: false,
          at: { position: { ...position, y: position.y + height(second) }, rotation }, velocity: { linear: { ...nothing, y: speed(second, side) }, angular: nothing },
        }],
      }],
    });
  };
  /** The chain with its difference at a second. The root stands at the origin without a turn. */
  const poseAt = ({ pose }: stateBodies.IStated, { value }: Raised, second: number): IAutoMovieResolvedPose => {
    const [below] = pose.bodies;
    const pieces: IAutoMovieResolvedPieces | undefined = value.find(({ interval }) => interval.start <= second && second <= interval.end);
    assert.ok(below !== undefined && pieces !== undefined);
    const [x, y, z] = pieces.place ? evaluateStagedCurve(pieces.place, second) : [0, 0, 0];
    const turn: readonly number[] = pieces.attitude ? evaluateStagedCurve(pieces.attitude, second) : [0, 0, 0, 0];
    const whole: readonly number[] = [turn[0]!, turn[1]!, turn[2]!, 1 + turn[3]!];
    const size: number = Math.hypot(...whole);
    return { bodies: [{
      ...below, values: below.values.map((one, coordinate) => one + (pieces.coordinates[coordinate] ? evaluateStagedCurve(pieces.coordinates[coordinate], second)[0]! : 0)),
      root: { position: { x: x!, y: y!, z: z! }, rotation: { x: whole[0]! / size, y: whole[1]! / size, z: whole[2]! / size, w: whole[3]! / size } },
    }] };
  };
  /** How far a part is from where it stands without the addition. */
  const shiftOf = (stated: stateBodies.IStated, raised: Raised, second: number, part: string): IAutoMovieVector3 => {
    const [there, here] = [placePart(stated.staging, poseAt(stated, raised, second), "chain", part), placePart(stated.staging, stated.pose, "chain", part)];
    return { x: there.position.x - here.position.x, y: there.position.y - here.position.y, z: there.position.z - here.position.z };
  };
  const isNear = (shift: IAutoMovieVector3, height: number, error: number): void =>
    assert.ok(Math.hypot(shift.x, shift.y - height, shift.z) <= error, `${JSON.stringify(shift)} in place of ${height}`);

  /** A height that rises from 1 s to 2 s and falls until 3 s, and its speed. No cubic follows it from one end to the other. */
  const pulseOf = (top: number): readonly [height: (second: number) => number, speed: (second: number) => number] => {
    const restOf = (second: number): number => Math.max(0, 1 - (second - 2) * (second - 2));
    return [(second) => top * restOf(second) * restOf(second), (second) => -4 * top * restOf(second) * (second - 2)];
  };

  test("a frame is where the addition wants it, at the keys and between them", (): void => {
    const stated = build(true);
    const raised = raise(stated, []);
    assert.ok(raised.success && (raised.warnings ?? []).length === 0);
    for (const second of [0, 0.4, 1, 1.7, 3, END]) isNear(shiftOf(stated, raised, second, "tip"), LIFT, 2e-3);
  });

  test("between two bends a pose is solved only where the joined ones miss what is asked there", (): void => {
    const stated = build(true);
    const secondsOf = (raised: Raised): readonly number[] => [...raised.value[0]!.coordinates[0]!.times];
    const [keys, looks] = [[1, 3], [0.5, 2, 3.5]];
    const even = raise(stated, [], keys, looks);
    assert.deepEqual(secondsOf(even), [0, 1, 3, END]);
    for (const second of looks) isNear(shiftOf(stated, even, second, "tip"), LIFT, 1e-3);
    // The poses at both bends ask for nothing, so nothing but a look can tell what is wanted between them.
    const pulse = raise(stated, [], keys, looks, ...pulseOf(LIFT));
    assert.ok(secondsOf(pulse).includes(2) && !secondsOf(pulse).includes(3.5), JSON.stringify(secondsOf(pulse)));
    isNear(shiftOf(stated, pulse, 2, "tip"), LIFT, 1e-3);
    // An addition may miss a tenth of the tolerance, whichever way its poses are found.
    const { distance } = stated.staging.staging.tolerance;
    for (const [share, times] of [[0.05, [0, 1, 3, END]], [0.3, [0, 1, 2, 3, END]]] as const)
      assert.deepEqual(secondsOf(raise(stated, [], keys, looks, ...pulseOf(share * distance))), times);
  });

  test.each([1, 32, 64])("%d looks over a steady lift add no poses and read each quarter on both sides", (count): void => {
    const stated = build(true);
    const looks = Array.from({ length: count }, (_, index) => 1 + 2 * (index + 1) / (count + 1));
    let reads = 0;
    const fold = vi.spyOn(AutoMovieKinematicsMotionFolding, "fold");
    let raised: Raised;
    try {
      raised = raise(stated, [], [1, 3], looks, () => {
        ++reads;
        return LIFT;
      });
      // Every look accepts the initial knots, so the subdivision reads the same fold.
      assert.equal(fold.mock.calls.length, 1);
    } finally {
      fold.mockRestore();
    }
    assert.ok(raised.success);
    assert.deepEqual([...raised.value[0]!.coordinates[0]!.times], [0, 1, 3, END]);
    // Two ends, two sides of the two bends and each look, then three samples per interval on both sides.
    assert.equal(reads, 2 + 2 * (2 + count) + 6 * (3 + count));
    for (const second of looks) isNear(shiftOf(stated, raised, second, "tip"), LIFT, 1e-3);
  });

  test("a long way is halved until each second of it holds, and no further where nothing can bring it nearer", (): void => {
    // Down, since 0.2 m further up the tip would be 1.24 m from the first joint of a chain of 1.2 m.
    const LONG: number = -0.2;
    const held: AutoMovieKinematicsMotionAddition.IRaising["held"] = [{ body: 0, link: 1, interval: { start: 0, end: END } }];
    for (const [fixed, bend] of [[true, 0], [false, 0], [true, 0.8]] as const) {
      const stated = build(fixed);
      const { distance } = stated.staging.staging.tolerance;
      // A bend that is left out uses up its allowance at the same time as the cubics use theirs.
      const jump: number = (bend * 0.1 * distance * 27) / 4;
      const [height, speed] = pulseOf(LONG);
      const tip = (second: number): number => height(second) + (jump / 2) * Math.max(0, 1 - Math.abs(second - 2));
      const raised = raise(stated, fixed ? [] : held, [1, 2, 3], [], tip, (second, side) =>
        speed(second) + (jump / 2) * ((side === "left" ? second > 1 && second <= 2 : second >= 1 && second < 2) ? 1 : (side === "left" ? second > 2 && second <= 3 : second >= 2 && second < 3) ? -1 : 0));
      assert.deepEqual(raised.warnings ?? [], []);
      for (let second: number = 1; second <= 3; second += 1 / 32) {
        isNear(shiftOf(stated, raised, second, "tip"), tip(second), distance / 8);
        if (!fixed) isNear(shiftOf(stated, raised, second, "link-1"), 0, distance / 8);
      }
      assert.ok(raised.value[0]!.coordinates[0]!.times.length <= 40, `${raised.value[0]!.coordinates[0]!.times.length} seconds are solved`);
    }
    const stated = build(true);
    // Down before the middle and up behind it: the poses at both ends and the one in the middle ask for nothing.
    const { distance } = stated.staging.staging.tolerance;
    const restOf = (second: number): number => Math.max(0, 1 - (second - 2) * (second - 2));
    const wave = (second: number): number => LIFT * (second - 2) * restOf(second) * restOf(second);
    const waved = raise(stated, [], [1, 3], [], wave, (second) => LIFT * restOf(second) * (restOf(second) - 4 * (second - 2) * (second - 2)));
    isNear(shiftOf(stated, waved, 1.5, "tip"), -9 * LIFT / 32, distance / 8);
    isNear(shiftOf(stated, waved, 2.5, "tip"), 9 * LIFT / 32, distance / 8);
    for (let second: number = 1; second <= 3; second += 1 / 32) isNear(shiftOf(stated, waved, second, "tip"), wave(second), distance / 8);
    // The chain is 1.2 m long, so it follows only until it is straight.
    const beyond = raise(stated, [], [1, 2, 3], [], ...pulseOf(3));
    assert.ok((beyond.warnings ?? []).some(({ kind }) => kind === "conflict"));
    assert.ok(beyond.value[0]!.coordinates[0]!.times.length <= 160, `${beyond.value[0]!.coordinates[0]!.times.length} seconds are solved`);
  });

  test("a bend counts by the way that it changes over the time beside it", (): void => {
    const stated = build(true);
    const { distance } = stated.staging.staging.tolerance;
    /** How much faster the first joint runs behind the second key than before it, when the addition has a bend there. */
    const bendOf = (jump: number, keys: readonly number[]): number => {
      const raised = raise(stated, [], keys, [], undefined, (second, side) => (second === 2 && side === "right" ? jump : 0));
      const curve = raised.value[0]!.coordinates[0]!;
      const [before, behind] = [2 - 1e-9, 2 + 1e-9].map((second) => evaluateStagedCurve(curve, second, 1)[0]!);
      return Math.abs(behind! - before!);
    };
    // A rate that differs by r at the end of a cubic of h seconds moves it by up to 4/27 r h. A tenth of the tolerance is free.
    const free: number = (0.1 * distance * 27) / 4;
    assert.ok(bendOf(0.8 * free, [1, 2, 3]) < 1e-6);
    assert.ok(bendOf(1.2 * free, [1, 2, 3]) > 1e-3);
    assert.ok(bendOf(1.2 * free, [1.5, 2, 2.5]) < 1e-6, "the same bend between two near keys");
    assert.ok(bendOf(2.4 * free, [1.5, 2, 2.5]) > 1e-3);
  });

  describe("Between the seconds that are looked at", (): void => {
    /** A lift that is nothing at both ends, in the middle and at both quarters: it rises from 1.05 s to 1.25 s and falls until 1.45 s. */
    const [MIDDLE, HALF] = [1.25, 0.2];
    const shareOf = (second: number): number => Math.max(0, 1 - Math.abs(second - MIDDLE) / HALF);
    const hidden = (second: number): number => LIFT * shareOf(second) ** 2 * (3 - 2 * shareOf(second));
    const hiddenSpeed = (second: number): number => (Math.sign(MIDDLE - second) * 6 * LIFT * shareOf(second) * (1 - shareOf(second))) / HALF;
    /** The greatest rates of these two cubics. A cubic has no fourth one. */
    const boundsOf = (known: boolean): AutoMovieKinematicsMotionAddition.IRaisedBounds => ({
      knots: [MIDDLE - HALF, MIDDLE, MIDDLE + HALF],
      rates: (start, end) => [known
        ? {
            place: Float64Array.of(2, ...(start >= MIDDLE - HALF && end <= MIDDLE + HALF
              ? [(1.5 * LIFT) / HALF, (6 * LIFT) / HALF ** 2, (12 * LIFT) / HALF ** 3]
              : [0, 0, 0]), 0),
            turn: Float64Array.of(1, 0, 0, 0, 0),
          }
        : null],
    });
    const kindsOf = ({ warnings = [] }: Raised): readonly string[] => warnings.map(({ kind }) => kind);

    test("a lift that every look misses is found where its rates are bounded, also beside a held link of a turning root", (): void => {
      const held: AutoMovieKinematicsMotionAddition.IRaising["held"] = [{ body: 0, link: 1, interval: { start: 0, end: END } }];
      for (const fixed of [true, false]) {
        const stated = build(fixed);
        const { distance } = stated.staging.staging.tolerance;
        // Without a bound nobody learns that there is a lift.
        const blind = raise(stated, fixed ? [] : held, [], [], hidden, hiddenSpeed);
        assert.deepEqual([blind.value, kindsOf(blind)], [[], []]);
        const raised = raise(stated, fixed ? [] : held, [], [], hidden, hiddenSpeed, boundsOf(true));
        assert.deepEqual(raised.warnings ?? [], []);
        for (let index: number = 0; index <= 4_096; ++index) {
          const second: number = (index / 4_096) * END;
          isNear(shiftOf(stated, raised, second, "tip"), hidden(second), distance);
          if (!fixed) isNear(shiftOf(stated, raised, second, "link-1"), 0, distance);
        }
      }
    });

    test("a lift without derivative bounds uses the original target at its bends and keeps the warning", () => {
      const stated = build(true);
      const raised = raise(stated, [], [], [], hidden, hiddenSpeed, boundsOf(false));
      assert.ok(raised.success);
      assert.deepEqual(kindsOf(raised), ["undecided"]);
      for (let index = 0; index <= 4096; ++index) {
        const second = (index / 4096) * END;
        isNear(shiftOf(stated, raised, second, "tip"), hidden(second), stated.staging.staging.tolerance.distance);
      }
    });

    test("what nothing bounds is told once at the addition and changes no curve", (): void => {
      const stated = build(true);
      const plain = raise(stated, []);
      const open = raise(stated, [], undefined, undefined, undefined, undefined, boundsOf(false));
      assert.deepEqual(open.value, plain.value);
      assert.deepEqual(kindsOf(plain), []);
      assert.deepEqual((open.warnings ?? []).map(({ kind, segments, value }) => [kind, segments, value]),
        [["undecided", ["statements", stated.numbers.get("sways")], `0 to ${END} s`]]);
    });

    test("an addition that is told as followed in part is not told again as open", (): void => {
      const stated = build(true);
      const still: AutoMovieKinematicsMotionAddition.IRaisedBounds = {
        knots: [], rates: () => [{ place: Float64Array.of(2, 0, 0, 0, 0), turn: Float64Array.of(1, 0, 0, 0, 0) }],
      };
      const raised = raise(stated, [{ body: 0, link: LINKS, interval: { start: 1, end: 2 } }], [0.5, 1.5, 3], [], undefined, undefined, still);
      assert.deepEqual(kindsOf(raised), ["conflict"]);
      assert.deepEqual(raised.value, raise(stated, [{ body: 0, link: LINKS, interval: { start: 1, end: 2 } }], [0.5, 1.5, 3]).value);
    });
  });

  test("a held link stays and what carries on behind it follows the addition", (): void => {
    const stated = build(false);
    const raised = raise(stated, [{ body: 0, link: 1, interval: { start: 0, end: END } }]);
    assert.ok(raised.success && (raised.warnings ?? []).length === 0, JSON.stringify(raised.success ? raised.warnings : raised.errors));
    for (const second of [0, 1, 1.5, END]) {
      isNear(shiftOf(stated, raised, second, "link-1"), 0, 1e-3);
      isNear(shiftOf(stated, raised, second, "tip"), LIFT, 2e-3);
    }
  });

  test("an addition fades where its own link is held, and what is missing is told at it", (): void => {
    const stated = build(true);
    // The keys beside the border would let the tip fall within 10 ms.
    const raised = raise(stated, [{ body: 0, link: LINKS, interval: { start: 1, end: 2 } }], [0.5, 0.99, 1.5, 2.01, 3]);
    for (const second of [1, 1.3, 2]) isNear(shiftOf(stated, raised, second, "tip"), 0, 1e-3);
    for (const second of [0.5, 0.9, 2.1, 3]) isNear(shiftOf(stated, raised, second, "tip"), LIFT, 2e-3);
    const middle: number = shiftOf(stated, raised, 0.95, "tip").y;
    assert.ok(middle > 0.3 * LIFT && middle < 0.7 * LIFT, `${middle} in the middle of the fade`);
    // It neither begins nor ends with a jump of its speed.
    for (const curve of raised.value[0]!.coordinates) for (const second of [1, 2]) assert.ok(Math.abs(evaluateStagedCurve(curve, second, 1)[0]!) < 1e-3);
    const told = (raised.warnings ?? []).filter(({ segments }) => segments[0] === "statements" && segments[1] === stated.numbers.get("sways"));
    assert.equal(told.length, 1);
    assert.equal(told[0]!.kind, "conflict");
    assert.ok(Math.abs((told[0]!.value as number) - LIFT) < 1e-3);
  });

  test("a link that stays held keeps its place where the addition fades beside it", (): void => {
    const stated = build(false);
    const { distance } = stated.staging.staging.tolerance;
    const raised = raise(stated, [
      { body: 0, link: 1, interval: { start: 0, end: END } },
      { body: 0, link: LINKS, interval: { start: 1, end: 2 } },
    ], [0.5, 1.5, 3], [], () => -0.2);
    for (let second: number = 0; second <= END; second += 1 / 32) isNear(shiftOf(stated, raised, second, "link-1"), 0, distance / 8);
    isNear(shiftOf(stated, raised, 1.5, "tip"), 0, distance / 8);
    isNear(shiftOf(stated, raised, 3, "tip"), -0.2, distance / 8);
  });

  test("a link that two statements hold one after the other is not let go between them", (): void => {
    const stated = build(true);
    const raised = raise(stated, [{ body: 0, link: LINKS, interval: { start: 0, end: 2 } }, { body: 0, link: LINKS, interval: { start: 2, end: END } }]);
    for (const second of [0, 1.95, 2, 2.05, END]) isNear(shiftOf(stated, raised, second, "tip"), 0, 1e-3);
  });

  test("mixed additions keep their original targets when axes move or an earlier demand drops out", (): void => {
    const interval: IAutoMovieMotionInterval = { start: 0, end: 1 };
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const [a, b] = ["a", "b"].map((of): IAutoMovieStagingAdditionTarget => ({
      type: "coordinate", coordinate: { body: "row", of, axis: "turn" }, factor: 1,
    }));
    const first: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: onBody("row", "aLink"), in: onBody("guide"), move: { ...zero, y: 0.03 },
    };
    const last: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: onBody("block"), in: onBody("row", "bLink"), move: { ...zero, x: 0.05 }, turn: { ...zero, z: 10 },
    };
    const mass: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: { type: "mass", bodies: ["block"] }, in: last.in, move: { ...zero, x: 0.05 },
    };
    const attitude = (degrees: number) => {
      const { x, y, z, w } = turnBy("z", degrees);
      return standCurve("attitude", [x, y, z, w], interval);
    };
    const block = (id: string) => createBlockRig({ id, mass: 1, half: { x: 0.1, y: 0.2, z: 0.3 }, sites: [] });
    const orders: readonly IAutoMovieStagingAddition["on"][] = [
      [last], [a!, b!, last], [last, a!, b!], [first, last], [last, first], [first, mass], [a!, b!, mass], [first, a!, last],
    ];
    for (const on of orders) for (const ramp of [0, RAMP]) {
      const start = { type: "instant", id: "start" } as const;
      const { staging, seconds, unknowns, numbers, pose } = stateBodies({
        bodies: [{ rig: createRowRig("row", ["a", "b"]), fixed: true }, { rig: block("block") }, { rig: block("guide") }],
        statements: [{
          type: "addition", id: "mix", on, ramp, during: { type: "interval", from: start, to: null },
          law: { type: "keys", curve: { keys: [{ at: start, value: 1 }] } },
        }],
      });
      // The guide has the exact motion requested for the block. Confusing the first
      // target's axes with the block would make its endpoints seem to need no correction.
      const pieces: readonly IAutoMovieResolvedPieces[] = pose.bodies.map(({ body, values }) => ({
        body, interval, holder: -1, still: values,
        place: body === 0 ? null : body === 1
          ? lineCurve("place", 0, 1, [0, 0, 0], [0, 0, 0.1])
          : lineCurve("place", 0, 1, [0.05, 0, 0], [0.05, 0, 0.2]),
        attitude: body === 0 ? null : attitude(body === 2 ? 10 : 0),
        coordinates: body === 0 ? [lineCurve("scalar", 0, 1, [0], [20]), null] : [],
      }));
      const statement: number = numbers.get("mix")!;
      const added = addLaws({
        staging, schedule: { seconds, phases: [], missed: [] }, pieces, additions: Int32Array.of(statement),
        follows: [], tolerance: staging.staging.tolerance,
      });
      assert.ok(added.success);
      assert.deepEqual(added.warnings ?? [], []);
      assert.deepEqual(added.value.frames.map(({ target }) => target), on.flatMap(({ type }, i) => type === "frame" ? [i] : []));
      for (const omit of on[0] === first ? [false, true] : [false]) for (const held of [false, true]) {
        const raised = AutoMovieKinematicsMotionAddition.raise({
          staging, seconds, pieces, held: held ? [{ body: 1, link: 0, interval }] : [],
          parts: [{
            interval, keys: [0.5], ramp, costs: new Float64Array(8).fill(1),
            part: { statements: new Int32Array(), unknowns: unknowns.slice(0, 2), after: new Int32Array() },
            moved: (second) => added.value.frames.flatMap(({ target }) => {
              const one = on[target]!;
              if (omit && one === first) return [];
              return [{
                statement, target, shift: true, turn: one === last,
                at: one === first
                  ? { position: zero, rotation: turnBy("x", 20 * second) }
                  : { position: { x: 0.05, y: 0, z: 0.2 * second }, rotation: turnBy("z", 10) },
                velocity: one === first
                  ? { linear: zero, angular: { ...zero, x: 20 } }
                  : { linear: { ...zero, z: 0.2 }, angular: zero },
              }];
            }),
          }],
        });
        assert.ok(raised.success);
        assert.deepEqual((raised.warnings ?? []).map(({ segments, kind }) => [segments, kind]), held ? [[["statements", statement], "conflict"]] : []);
        if (held) {
          const [miss] = raised.warnings!;
          assert.match(miss!.reason, /From 0 s to 1 s/);
          near(miss!.value as number, 0.1, staging.staging.tolerance.distance, "largest missed shift");
          assert.equal(miss!.reason.includes("10 degrees"), on.includes(last));
        }
        assert.deepEqual(raised.value.map(({ body }) => body), [0, 1]);
        const [, change] = raised.value;
        const turn = turnBy("z", !held && on.includes(last) ? 10 : 0);
        for (const second of [0, 0.5, 1]) {
          nearAll(evaluateStagedCurve(change!.place, second), held ? [0, 0, 0] : [0.05, 0, 0.1 * second], 1e-6, "shift");
          nearAll(evaluateStagedCurve(change!.place, second, 1), [0, 0, held ? 0 : 0.1], 1e-6, "rate");
          nearAll(evaluateStagedCurve(change!.attitude, second), [0, 0, turn.z, turn.w - 1], 1e-6, "turn");
          nearAll(evaluateStagedCurve(change!.attitude, second, 1), [0, 0, 0, 0], 1e-6, "turn rate");
        }
      }
    }
  });

  test("a root goes over to a holder within an addition, and each side is told apart from its own holder alone", (): void => {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const box = (id: string) => createBlockRig({ id, mass: 1, half: { x: 0.1, y: 0.2, z: 0.3 }, sites: [] });
    // The guide stands a metre aside, so the place of the block is another number in its axes.
    const { staging, seconds, unknowns, numbers, pose } = stateBodies({
      bodies: [{ rig: box("block") }, { rig: box("guide"), place: { position: { ...zero, x: 1 }, rotation: { ...zero, w: 1 } }, fixed: true }],
      instants: { start: 0, middle: 1, last: 2 },
      statements: [
        { type: "addition", id: "lift", ramp: 0, during: spanOf(atMoment("start")), law: { type: "keys", curve: { keys: [{ at: atMoment("start"), value: 1 }] } },
          on: [{ type: "frame", frame: onBody("block"), in: { type: "world" }, move: { ...zero, y: LIFT } }] },
        meetAt("hold", spanOf(atMoment("middle")), onBody("block"), onBody("guide")),
      ],
    });
    const [first, second]: readonly IAutoMovieMotionInterval[] = [{ start: 0, end: 1 }, { start: 1, end: 2 }];
    const hold: number = numbers.get("hold")!;
    const piece = (body: number, interval: IAutoMovieMotionInterval, holder: number, x: number): IAutoMovieResolvedPieces => ({
      body, interval, holder, place: standCurve("place", [x, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [], still: pose.bodies[body]!.values,
    });
    const raised = AutoMovieKinematicsMotionAddition.raise({
      staging, seconds, held: [],
      pieces: [piece(0, first!, -1, 0), piece(0, second!, hold, -1), piece(1, { start: 0, end: 2 }, -1, 1)],
      parts: [{
        interval: { start: 0, end: 2 }, keys: [0.5, 1.5], ramp: 0, costs: new Float64Array(6).fill(1),
        part: { statements: new Int32Array(), unknowns: unknowns.filter(({ body }) => body === 0), after: new Int32Array() },
        moved: () => [{
          statement: numbers.get("lift")!, target: 0, shift: true, turn: false,
          at: { position: { ...zero, y: LIFT }, rotation: { ...zero, w: 1 } }, velocity: { linear: zero, angular: zero },
        }],
      }],
    });
    assert.ok(raised.success, JSON.stringify(raised));
    assert.deepEqual(raised.warnings ?? [], []);
    assert.deepEqual(raised.value.map(({ interval, holder }) => [interval, holder]), [[first, -1], [second, hold]]);
    for (const { place, interval: { start, end } } of raised.value)
      for (const at of [start, (start + end) / 2, end]) nearAll(evaluateStagedCurve(place!, at), [0, LIFT, 0], 1e-6, `lift at ${at}`);
  });

  test("a body that nothing can move for the addition gets no curves, and the whole lift is told as missing", (): void => {
    const stated = build(true);
    const raised = raise({ ...stated, unknowns: [] }, []);
    assert.ok(raised.success);
    assert.deepEqual(raised.value, []);
    assert.deepEqual((raised.warnings ?? []).map(({ segments, kind }) => [segments, kind]), [[["statements", stated.numbers.get("sways")], "conflict"]]);
    near(raised.warnings![0]!.value as number, LIFT, stated.staging.staging.tolerance.distance, "missing lift");
  });

  test("raise reuses bound pose rig layouts across keys and matches fresh/edit/restore parity", (): void => {
    const stated = build(true);
    const bindSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "bind");
    const solveSpy = vi.spyOn(AutoMovieKinematicsPoseSolve, "solve");
    const keys = [0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    let base: Raised;
    try {
      base = raise(stated, [], keys, [], ...pulseOf(LIFT));
      // Bound solver is constructed once per raise() call and unbound solve() is never called directly.
      assert.equal(bindSpy.mock.calls.length, 1);
      assert.deepEqual(bindSpy.mock.calls[0], [{ kept: true }]);
      assert.equal(solveSpy.mock.calls.length, 0);
    } finally {
      bindSpy.mockRestore();
      solveSpy.mockRestore();
    }
    // Compare against fresh baseline, edited lift, and restored lift parity.
    const fresh = raise(stated, [], keys, [], ...pulseOf(LIFT));
    assert.ok(base.success && fresh.success);
    assert.deepEqual(base.value, fresh.value);
    const edited = raise(stated, [], keys, [], ...pulseOf(LIFT * 0.5));
    assert.ok(edited.success);
    assert.notDeepEqual(edited.value, fresh.value);
    const restored = raise(stated, [], keys, [], ...pulseOf(LIFT));
    assert.deepEqual(restored.value, fresh.value);

    // Localized refinement wave skips already-converged outer spans when calling PoseJoining.join.
    const joinSpy = vi.spyOn(AutoMovieKinematicsPoseJoining, "join");
    try {
      const localPulse = (second: number): number => {
        const u = Math.max(0, 1 - 4 * (second - 1.5) * (second - 1.5));
        return -0.2 * u * u;
      };
      const localSpeed = (second: number): number => {
        const d = second - 1.5;
        const u = Math.max(0, 1 - 4 * d * d);
        return u > 0 ? 3.2 * d * u : 0;
      };
      const localized = raise(stated, [], [0.5, 1, 2, 2.5, 3, 3.5], [], localPulse, localSpeed);
      assert.ok(localized.success);
      const waveKnotCounts = joinSpy.mock.calls.map(([arg]) => arg.knots.length);
      const finalCount = waveKnotCounts.at(-1)!;
      assert.ok(waveKnotCounts.length >= 2);
      assert.ok(waveKnotCounts.slice(0, -1).some((n) => n < finalCount), `wave counts ${JSON.stringify(waveKnotCounts)}`);
    } finally {
      joinSpy.mockRestore();
    }
  });
});
