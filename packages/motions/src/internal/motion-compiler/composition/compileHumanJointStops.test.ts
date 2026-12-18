import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IStagedKey } from "../../gesture-vocabulary/phrases/human-hand-sequence/IStagedKey";
import { prepareContinuingGripTracks } from "../../part-composition/prepareContinuingGripTracks";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanJointTrackKeys } from "../../prepared-tracks/IHumanJointTrackKeys";
import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { ZERO } from "../../reference-frames/ZERO";
import { compileHumanJointStops } from "./compileHumanJointStops";

test("one staged clock serves independently owned joints without reading an unrequested lane", (): void => {
  const times: number[] = [];
  const staged: IStagedKey[] = [-0, 2, 3].map((second: number, i: number): IStagedKey => ({
    get time(): number {
      times.push(second);
      return second;
    },
    stop: true,
    angles: [
      { x: [-0, 8, -4][i]!, y: 3, z: -1 },
      undefined,
      { get x(): number { throw new Error("Unused joint"); }, y: 0, z: 0 },
    ],
  }));
  const compile: ReturnType<typeof compileHumanJointStops<IStagedKey>> = compileHumanJointStops(staged);
  assert.ok(compile);
  const joint: IAutoMovieMotionHumanPreparedCurve | undefined = compile(first);
  const rest: IAutoMovieMotionHumanPreparedCurve | undefined = compile(
    (key: IStagedKey): IAutoMovieVector3 => key.angles[1] ?? ZERO,
  );
  assert.ok(joint && rest);
  exactLanes(times, [-0, 2, 3]);
  assert.notEqual(joint.times, rest.times);
  assert.notEqual(joint.coefficients, rest.coefficients);
  assert.ok(Object.is(joint.coefficients[0], -0));
  exactCurve(joint, reference(staged));
  exactCurve(rest, reference(staged, 1));
  staged[1]!.angles[0] = ZERO;
  const read: (time: number) => IAutoMovieVector3 = prepareReadPreparedVector(joint);
  // The minimum-jerk quintic at 1/4 is 53/512. All operands here are dyadic.
  exactVector(read(2.25), { x: 8 - 12 * 53 / 512, y: 3, z: -1 });
  exactVector(read(0.5), { x: 8 * 53 / 512, y: 3, z: -1 });
  exactVector(prepareReadPreparedVector(rest)(0.5), ZERO);
});

test("uncertain bounds, invalid clocks and non-stop keys keep full curve admission", (): void => {
  const key: IStagedKey = { time: 0, stop: true, angles: [ZERO] };
  const held: IStagedKey = { ...key, time: -0, angles: [{ x: -0, y: Number.MAX_VALUE, z: 0 }] };
  const single: IAutoMovieMotionHumanPreparedCurve | undefined = compileHumanJointStops([held])?.(first);
  assert.ok(single);
  exactCurve(single, reference([held]));
  for (const time of [0, -1, NaN, Infinity, -Infinity]) {
    const staged: IStagedKey[] = [key, { ...key, time }];
    assert.equal(compileHumanJointStops(staged), undefined);
    assert.throws((): void => { reference(staged); }, /Invalid generated vector curve/);
  }
  for (const [time, value, reason] of [
    [1, NaN, /Invalid generated vector curve/],
    [1, Infinity, /Invalid generated vector curve/],
    [1, Number.MAX_VALUE, /Invalid generated vector curve/],
    [Number.MIN_VALUE, 1, /Invalid generated vector curve/],
    [2 ** -220, 1, /Unrepresentable generated vector polynomial/],
    [2 ** 220, 1, /Unrepresentable generated vector polynomial/],
  ] as const) {
    const staged: IStagedKey[] = [key, { time, stop: true, angles: [{ x: value, y: 0, z: 0 }] }];
    assert.equal(compileHumanJointStops(staged)?.(first), undefined);
    assert.throws((): void => { reference(staged); }, reason);
  }
  const pass: IStagedKey[] = [key, { ...key, time: 1, stop: false }];
  assert.equal(compileHumanJointStops(pass), undefined);
  assert.equal(reference(pass).degree, 3);
  // Large common offsets can be safe despite an inconclusive speed bound.
  const flat: IStagedKey[] = [held, { ...held, time: 1 }];
  assert.equal(compileHumanJointStops(flat)?.(first), undefined);
  assert.equal(reference(flat).coefficients[6], Number.MAX_VALUE);
});

test("live two-key inputs keep axis-major reads and a carried grip snapshots only its active fingers", (): void => {
  const bone: "leftIndexProximal" = "leftIndexProximal";
  let y: number = 1;
  const reads: number[] = [];
  const keys: IHumanJointTrackKeys = {
    bone, start: 0, end: 1, blend: "replace",
    angles: [
      { type: "stop", time: 0, value: { x: 0, get y(): number { reads.push(y); return y; }, z: 0 } },
      { type: "stop", time: 1, value: { get x(): number { y = 3; return 4; }, y: 0, z: 0 } },
    ],
  };
  const live: ReturnType<typeof prepareHumanJointTrack> = prepareHumanJointTrack(keys);
  exactLanes(reads, [3]);
  assert.equal(prepareReadPreparedVector(live.angles)(0).y, 3);
  const pair: IHumanJointTrackKeys = {
    ...keys,
    angles: [{ type: "stop", time: 0, value: ZERO }, { type: "stop", time: 1, value: { x: 1, y: -2, z: 3 } }],
    weight: [{ type: "stop", time: 0, value: 0 }, { type: "stop", time: 1, value: 1 }],
  };
  const actual: typeof live = prepareHumanJointTrack(pair, "generatedStops");
  const expected: typeof live = prepareHumanJointTrack(pair);
  sameShape(actual, expected);
  assert.equal(actual.type, "joint");
  assert.equal(actual.bone, bone);
  assert.equal(actual.blend, "replace");
  assert.equal(actual.start, 0);
  assert.equal(actual.end, 1);
  assert.ok(actual.weight && expected.weight);
  exactCurve(actual.weight, expected.weight);
  exactCurve(actual.angles, expected.angles);
  const grip: ReturnType<typeof prepareContinuingGripTracks> = prepareContinuingGripTracks(
    prepareHumanPart({
      holds: [
        { prop: "cup", side: "left", start: 0, fingers: {
          get leftIndexProximal(): readonly [number, number, number] { reads.push(5); return [5, -0, 2]; },
        } },
        { prop: "absent", side: "right", start: 0, fingers: {
          get rightIndexProximal(): never { throw new Error("Unmatched grip"); },
        } },
      ],
      contacts: [{
        part: "leftHand", kind: "grip", start: 0, end: 0.5,
        support: { kind: "prop", subject: "cup", point: "handle" },
      }],
    }),
    2,
  );
  exactLanes(reads, [3, 5]);
  assert.equal(grip.length, 1);
  assert.equal(grip[0]!.end, 1);
  assert.equal(grip[0]!.entered, true);
  exactLanes(grip[0]!.angles.coefficients, [5, -0, 2]);
});

function sameShape(actual: object, expected: object): void {
  assert.equal(Object.getPrototypeOf(actual), Object.getPrototypeOf(expected));
  assert.deepEqual(Reflect.ownKeys(actual), Reflect.ownKeys(expected));
}

// Zero tolerance. The same encoder receives identical binary64 inputs,
// including signs of zero. The analytic samples above are exactly dyadic.
function exactLanes(actual: readonly number[], expected: readonly number[]): void {
  sameShape(actual, expected);
  assert.equal(actual.length, expected.length);
  for (let i: number = 0; i < expected.length; ++i)
    assert.equal(actual[i], expected[i], `component ${i}`);
}

function exactVector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  sameShape(actual, expected);
  for (const axis of ["x", "y", "z"] as const) assert.equal(actual[axis], expected[axis], axis);
}

function exactCurve(actual: IAutoMovieMotionHumanPreparedCurve, expected: IAutoMovieMotionHumanPreparedCurve): void {
  sameShape(actual, expected);
  assert.equal(actual.width, expected.width);
  assert.equal(actual.degree, expected.degree);
  assert.equal(actual.minimumJerk, expected.minimumJerk);
  exactLanes(actual.times, expected.times);
  exactLanes(actual.coefficients, expected.coefficients);
  for (const field of ["origins", "stops"] as const) {
    const values: readonly number[] | undefined = expected[field];
    if (values === undefined) assert.equal(actual[field], undefined);
    else {
      assert.ok(actual[field]);
      exactLanes(actual[field], values);
    }
  }
}

function first(key: IStagedKey): IAutoMovieVector3 {
  return key.angles[0] ?? ZERO;
}

function reference(staged: readonly IStagedKey[], slot: number = 0): IAutoMovieMotionHumanPreparedCurve {
  return prepareHumanCurve({
    type: "vector",
    keys: staged.map((key: IStagedKey): AutoMovieCoreMotionKeyCurve.IVectorKey => ({
      type: key.stop ? "stop" : "pass",
      time: key.time,
      value: key.angles[slot] ?? ZERO,
    })),
  });
}
