import { nclose } from "@automovie/config";
import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { refuseHumanMissing } from "../../human-performance-reading/refuseHumanMissing";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareHumanDriveKeys } from "./prepareHumanDriveKeys";

test("a driven crank keeps two complete turns and binds the live key once", (): void => {
  let reads: number = 0;
  const read: Read = travel({ start: 0, end: 1 }, [
    { time: "start", travel: 0 },
    { time: "end", get travel(): number { return 720 * ++reads; }, stop: true },
  ]);
  // A rest-to-rest minimum-jerk turn reaches 53/512 of the span at one quarter.
  checkSamples(read, [
    [1, 720], [0.25, 74.53125], [0.5, 360], [0, 0], [0.75, 645.46875], [1, 720],
  ]);
  assert.equal(reads, 1);
});

test("a hinge with a dwell lands on both stops without crossing either limit", (): void => {
  const read: Read = travel(
    { start: 0, down: 0.25, lift: 0.5, up: 0.875 },
    [
      { time: "start", travel: 0 },
      { time: "down", travel: 12, stop: true },
      { time: "lift", travel: 12, stop: true },
      { time: "up", travel: 0, stop: true },
    ],
  );
  checkSamples(read, [[0.875, 0], [0.6875, 6], [0.5, 12], [0.375, 12], [0.25, 12], [0, 0]]);
  for (const key of [0, 0.25, 0.5, 0.875])
    for (const forward of [true, false]) {
      const value: number = read(AutoMovieCoreMath.adjacentFloat64(key, forward));
      assert.ok(0 <= value && value <= 12);
    }
});

test("an articulation slows to a halt only at a key that stops it", (): void => {
  const times: Readonly<Record<string, number>> = { start: 0, middle: 1, end: 2 };
  function across(stop: boolean): number {
    const read: Read = travel(times, [
      { time: "start", travel: 0 },
      { time: "middle", travel: 1, stop },
      { time: "end", travel: 2, stop: true },
    ]);
    checkSamples(read, [[0, 0], [1, 1], [2, 2]]);
    return read(1.0078125) - read(0.9921875);
  }
  // Two equal strokes in equal times have a unit mean rate at their shared key.
  assert.ok(across(false) > 0.0078125);
  // Minimum jerk leaves a stop with the cube of time, at most ten times it.
  assert.ok(across(true) <= 20 * 0.0078125 ** 3);
});

test("an articulation leaves from where it rests as the action is entered", (): void => {
  const asked: number[] = [];
  const read: Read = travel(
    { dip: 1, end: 2 },
    [{ time: "dip", travel: 0 }, { time: "end", travel: -30, stop: true }],
    { rope: { crank: 90 } },
    asked,
  );
  // It rests until the first key, then turns by its travel and stays there.
  checkSamples(read, [[0, 90], [0.5, 90], [1, 90], [1.5, 75], [2, 60], [3, 60]]);
  assert.deepEqual(asked, [3]);
});

test("a key at rest brings the articulation back to its own zero", (): void => {
  const read: Read = travel(
    { dip: 1, end: 2 },
    [{ time: "dip", travel: 0 }, { time: "end", travel: "rest", stop: true }],
    { rope: { crank: 90 } },
    [],
  );
  checkSamples(read, [[0, 90], [1, 90], [1.5, 45], [2, 0], [3, 0]]);
});

test("a key without travel to leave from, a reversed clock and an absent prop never reach playback", (): void => {
  function refused(
    times: Readonly<Record<string, number>>,
    keys: readonly IAutoMovieMotionHumanDriveKey[],
    props: Scene = { rope: {} },
  ): readonly IAutoMovieMotionError[] {
    const result: ReturnType<typeof prepareHumanDriveKeys> = prepare(times, keys, props);
    assert.ok(!result.success);
    assert.equal(result.value, null);
    return result.errors;
  }
  function axes(errors: readonly IAutoMovieMotionError[]): string[] {
    return errors.map(({ axis }: IAutoMovieMotionError): string => axis);
  }
  const start: IAutoMovieMotionHumanDriveKey = { time: "start", travel: 0 };
  const end: IAutoMovieMotionHumanDriveKey = { time: "end", travel: 1, stop: true };
  assert.deepEqual(axes(refused({}, [])), ["operands[0].props.keys"]);
  assert.deepEqual(axes(refused({ end: 1 }, [end])), ["operands[0].props.keys"]);
  assert.deepEqual(axes(refused({ start: 0, end: 0 }, [start, end])), ["keys[1].time"]);
  assert.deepEqual(axes(refused({ start: 0, end: 1 }, [start, { ...end, travel: NaN }])), ["keys[1].value"]);
  // Seconds whose quintic leaves the representable range are refused whole.
  for (const time of [1e-80, 1e80])
    assert.deepEqual(axes(refused({ start: 0, end: time }, [start, end])), ["keys"]);
  const absent: IAutoMovieMotionError = refused({ start: 0, end: 1 }, [start, end], {})[0]!;
  assert.equal(absent.value, "rope");
  assert.equal(absent.location?.filmTime, 3);
});

/** The resting state of each articulation of each prop in the scene. */
type Scene = Readonly<Record<string, Readonly<Record<string, number>>>>;

type Read = ReturnType<typeof prepareReadPreparedScalar>;

/** Read props that rest in one state, recording the film seconds asked for. */
function resting(
  scene: Scene,
  asked: number[] = [],
): IAutoMovieMotionHumanActionContext["prop"] {
  return (name: string): IAutoMovieMotionHumanPropReader => {
    const state: Scene[string] | undefined = scene[name];
    if (state === undefined) throw refuseHumanMissing("prop", name, Object.keys(scene));
    return {
      prop: { subject: name } as IAutoMovieMotionHumanPropReader["prop"],
      frame: (): never => { throw new Error("A drive needs no placement"); },
      state: (t: number): Scene[string] => {
        asked.push(t);
        return state;
      },
    };
  };
}

function prepare(
  times: Readonly<Record<string, number>>,
  keys: readonly IAutoMovieMotionHumanDriveKey[],
  scene: Scene = { rope: {} },
  asked?: number[],
): ReturnType<typeof prepareHumanDriveKeys> {
  return prepareHumanDriveKeys(
    { subject: "rider", offset: 3, prop: resting(scene, asked) },
    { time: (instant: string): number => times[instant]! },
    { prop: "rope", articulation: "crank", keys },
    "operands[0]",
  );
}

function travel(
  times: Readonly<Record<string, number>>,
  keys: readonly IAutoMovieMotionHumanDriveKey[],
  scene?: Scene,
  asked?: number[],
): Read {
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(prepare(times, keys, scene, asked));
  return prepareReadPreparedScalar(part.drives[0]!.travel);
}

function checkSamples(read: Read, samples: readonly [number, number][]): void {
  // Power-of-two spans and dyadic samples keep each intermediate exactly
  // representable for these small integer linear and minimum-jerk motions.
  for (const [time, expected] of samples)
    assert.ok(nclose(read(time), expected, 0), `travel at ${time} should be ${expected}`);
}
