import { nclose } from "@automovie/config";
import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionScalarKey,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../index";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareHumanDriveKeys } from "./prepareHumanDriveKeys";

test("a driven crank keeps two complete turns and binds the live key once", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"turn">> = AutoMovieMotionCompiler.human<"turn">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "turn", length: 1, fixed: true }] } },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "drive", index: 0 }],
    policy: {},
  });
  let reads: number = 0;
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepare(context, {
    operands: [{
      type: "drive",
      props: {
        prop: "rope",
        articulation: "crank",
        keys: [
          { type: "stop", time: 0, value: 0 },
          { type: "stop", get time(): number { return ++reads; }, value: 720 },
        ],
      },
    }],
  }));
  const drive: IAutoMovieMotionHumanPrepared["drives"][number] = plan.drives[0]!;
  assert.equal(drive.prop, "rope");
  assert.equal(drive.articulation, "crank");
  const read: ReturnType<typeof prepareReadPreparedScalar> = prepareReadPreparedScalar(drive.travel);
  // A rest-to-rest minimum-jerk turn reaches 53/512 of the span at one quarter.
  checkSamples(read, [[1, 720], [0.25, 74.53125], [0.5, 360], [0, 0], [0.75, 645.46875], [1, 720]]);
  assert.equal(reads, 1);
});

test("a hinge with a dwell lands on both stops without crossing either limit", (): void => {
  const context: Parameters<typeof prepareHumanDriveKeys>[0] = { subject: "player", offset: 0 };
  const part = requireMotionValue(prepareHumanDriveKeys(context, {
    prop: "key",
    articulation: "hinge",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: 0.25, value: 12 },
      { type: "stop", time: 0.5, value: 12 },
      { type: "stop", time: 0.875, value: 0 },
    ],
  }));
  const read = prepareReadPreparedScalar(part.drives[0]!.travel);
  checkSamples(read, [[0.875, 0], [0.6875, 6], [0.5, 12], [0.375, 12], [0.25, 12], [0, 0]]);
  for (const key of [0, 0.25, 0.5, 0.875])
    for (const forward of [true, false]) {
      const value = read(AutoMovieCoreMath.adjacentFloat64(key, forward));
      assert.ok(0 <= value && value <= 12);
    }
});

test("a drive reverses its outgoing rate while preserving the incoming segment", (): void => {
  const context: Parameters<typeof prepareHumanDriveKeys>[0] = { subject: "rider", offset: 0 };
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(prepareHumanDriveKeys(context, {
    prop: "slider",
    articulation: "slide",
    keys: [
      { type: "velocity", time: 0, value: 0, velocity: 1 },
      { type: "velocity", time: 1, value: 1, velocity: 1, after: -1 },
      { type: "velocity", time: 2, value: 0, velocity: -1 },
    ],
  }));
  const read: ReturnType<typeof prepareReadPreparedScalar> = prepareReadPreparedScalar(part.drives[0]!.travel);
  checkSamples(read, [[1.5, 0.5], [1, 1], [0.125, 0.125], [1.875, 0.125], [0, 0]]);
});

test("invalid seconds, nonfinite lanes and unencodable drive coefficients never reach playback", (): void => {
  const context: Parameters<typeof prepareHumanDriveKeys>[0] = { subject: "rider", offset: 3 };
  function refused(keys: readonly IAutoMovieMotionScalarKey[]): string[] {
    const result: ReturnType<typeof prepareHumanDriveKeys> = prepareHumanDriveKeys(context, { prop: "rope", articulation: "crank", keys });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    return result.errors.map(({ axis }: IAutoMovieMotionError): string => axis);
  }
  const start: IAutoMovieMotionScalarKey = { type: "stop", time: 0, value: 0 } as const;
  assert.deepEqual(refused([]), ["keys.length"]);
  assert.deepEqual(refused([start, start]), ["keys[1].time"]);
  assert.deepEqual(refused([{
    type: "velocity", time: NaN, value: Infinity, velocity: -Infinity, after: NaN,
  }]), ["keys[0].time", "keys[0].value", "keys[0].velocity", "keys[0].after"]);
  assert.deepEqual(refused([start, { type: "stop", time: 1e-80, value: 1 }]), ["keys"]);
  for (const time of [1e80, 1e100])
    assert.deepEqual(refused([start, { type: "stop", time, value: 1 }]), ["keys"]);
  assert.deepEqual(refused([
    { ...start, time: -Number.MAX_VALUE },
    { type: "stop", time: Number.MAX_VALUE, value: 1 },
  ]), ["keys"]);
});

test("large representable clocks retain minimum-jerk travel at and around their shared key", (): void => {
  const context: Parameters<typeof prepareHumanDriveKeys>[0] = { subject: "rider", offset: 0 };
  const span: number = 2 ** 180;
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(prepareHumanDriveKeys(context, {
    prop: "slider",
    articulation: "slide",
    keys: [
      { type: "stop", time: 0, value: 0 },
      { type: "stop", time: span, value: 1 },
      { type: "stop", time: span * 2, value: 0 },
    ],
  }));
  const read: ReturnType<typeof prepareReadPreparedScalar> = prepareReadPreparedScalar(part.drives[0]!.travel);
  checkSamples((share: number): number => read(span * share), [
    [2, 0], [1.25, 459 / 512], [1, 1], [0.75, 459 / 512],
    [0.5, 0.5], [0.25, 53 / 512], [0, 0],
  ]);
});

test("a linear drive is representable when a cubic with the same endpoints loses its bend", (): void => {
  const context: Parameters<typeof prepareHumanDriveKeys>[0] = { subject: "rider", offset: 0 };
  const span: number = 2 ** 540;
  function resolve(arrival: number): ReturnType<typeof prepareHumanDriveKeys> {
    return prepareHumanDriveKeys(context, {
      prop: "slider",
      articulation: "slide",
      keys: [
        { type: "velocity", time: 0, value: 0, velocity: 1 / span },
        { type: "velocity", time: span, value: 1, velocity: arrival },
      ],
    });
  }
  const linear: IAutoMovieMotionHumanPreparedPart = requireMotionValue(resolve(1 / span));
  checkSamples(prepareReadPreparedScalar(linear.drives[0]!.travel), [[span / 2, 0.5], [span, 1]]);
  // Stopping instead requires a midpoint of 5/8. Both nonlinear terms
  // underflow, so checking only the final value would accept a straight line.
  const bent: ReturnType<typeof resolve> = resolve(0);
  assert.ok(!bent.success);
  assert.equal(bent.value, null);
  assert.equal(bent.errors[0]?.axis, "keys");
});

function checkSamples(
  read: (time: number) => number,
  samples: readonly [number, number][],
): void {
  // Power-of-two spans and dyadic samples keep each intermediate exactly
  // representable for these small integer linear and minimum-jerk motions.
  for (const [time, expected] of samples)
    assert.ok(nclose(read(time), expected, 0), `travel at ${time} should be ${expected}`);
}
