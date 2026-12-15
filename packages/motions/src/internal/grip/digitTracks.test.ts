import { nclose } from "@automovie/config";
import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import type { IDigitKey } from "./IDigitKey";
import { digitTracks } from "./digitTracks";

test("one grip prepares its weight once for every finger and another grip stays independent", () => {
  let reads: number = 0;
  let peak: number = 1;
  const weight: AutoMovieCoreMotionKeyCurve.IKey[] = [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, get value(): number { ++reads; return peak; } },
  ];
  const window: { start: number; end: number } = { start: 0, end: 1 };
  const open: IDigitKey = { time: 0, joints: {} };
  const single: IDigitKey = { time: 1, joints: { leftIndexProximal: [20, 0, 0] } };
  const pair: IDigitKey = { time: 1, joints: { ...single.joints, leftMiddleProximal: [40, 0, 0] } };
  assert.equal(digitTracks([open], weight, window).length, 0);
  assert.equal(reads, 0);
  const first: ReturnType<typeof digitTracks> = digitTracks([open, single], weight, window);
  const perGrip: number = reads;
  assert.ok(perGrip > 0);
  peak = 0.5;
  const second: ReturnType<typeof digitTracks> = digitTracks([open, pair], weight, window);
  assert.equal(second.length, 2);
  assert.equal(second[0]!.weight, second[1]!.weight);
  assert.ok(nclose(prepareReadPreparedScalar(second[0]!.weight!)(0.5), 0.25, 1e-12));
  assert.ok(nclose(prepareReadPreparedScalar(first[0]!.weight!)(0.5), 0.5, 1e-12));
  assert.equal(reads, 2 * perGrip);
});
