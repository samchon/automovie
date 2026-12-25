import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingAddition,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../internal/curve-writing/standCurve";
import { drawChain } from "../internal/test/drawChain";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { placePart } from "../internal/test/placePart";
import { stateBodies } from "../internal/test/stateBodies";
import { AutoMovieKinematicsMotionAddition } from "./AutoMovieKinematicsMotionAddition";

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
  /** Lift the tip over the chain at rest, by the same height all the time. */
  const raise = (stated: stateBodies.IStated, held: AutoMovieKinematicsMotionAddition.IRaising["held"], keys: readonly number[] = [1, 2, 3]): Raised => {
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
        interval, keys, ramp: RAMP,
        part: { statements: new Int32Array(), unknowns, after: new Int32Array() },
        costs: new Float64Array(LINKS + (fixed ? 0 : 6)).fill(1),
        moved: () => [{
          statement: numbers.get("sways")!, target: 0, shift: true, turn: false,
          at: { position: { ...position, y: position.y + LIFT }, rotation }, velocity: { linear: nothing, angular: nothing },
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

  test("a frame is where the addition wants it, at the keys and between them", (): void => {
    const stated = build(true);
    const raised = raise(stated, []);
    assert.ok(raised.success && (raised.warnings ?? []).length === 0);
    for (const second of [0, 0.4, 1, 1.7, 3, END]) isNear(shiftOf(stated, raised, second, "tip"), LIFT, 2e-3);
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

  test("a link that two statements hold one after the other is not let go between them", (): void => {
    const stated = build(true);
    const raised = raise(stated, [{ body: 0, link: LINKS, interval: { start: 0, end: 2 } }, { body: 0, link: LINKS, interval: { start: 2, end: END } }]);
    for (const second of [0, 1.95, 2, 2.05, END]) isNear(shiftOf(stated, raised, second, "tip"), 0, 1e-3);
  });

  test("a body that nothing can move for the addition gets no curves", (): void => {
    const stated = build(true);
    assert.deepEqual(raise({ ...stated, unknowns: [] }, []), { success: true, value: [] });
  });
});
