import { nclose } from "@automovie/config";
import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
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
  // The key curve reads each key value once while it prepares the weight.
  assert.equal(reads, 1);
  peak = 0.5;
  const second: ReturnType<typeof digitTracks> = digitTracks([open, pair], weight, window);
  assert.equal(second.length, 2);
  assert.equal(second[0]!.weight, second[1]!.weight);
  assert.ok(nclose(prepareReadPreparedScalar(second[0]!.weight!)(0.5), 0.25, 1e-12));
  assert.ok(nclose(prepareReadPreparedScalar(first[0]!.weight!)(0.5), 0.5, 1e-12));
  assert.equal(reads, 2);
});

test("a grip reads its weight once whatever its finger count and each finger angle once per shape", () => {
  let weightReads: number = 0;
  const weight: AutoMovieCoreMotionKeyCurve.IKey[] = [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, get value(): number { ++weightReads; return 1; } },
  ];
  const angleReads: Map<AutoMovieHumanoidBone, number> = new Map();
  function counted(
    angles: Partial<Record<AutoMovieHumanoidBone, [number, number, number]>>,
  ): IDigitKey["joints"] {
    const joints: IDigitKey["joints"] = {};
    for (const bone of Object.keys(angles) as AutoMovieHumanoidBone[])
      Object.defineProperty(joints, bone, {
        enumerable: true,
        get(): [number, number, number] {
          angleReads.set(bone, (angleReads.get(bone) ?? 0) + 1);
          return angles[bone]!;
        },
      });
    return joints;
  }
  const window: { start: number; end: number } = { start: 0, end: 1 };
  const fingers: readonly AutoMovieHumanoidBone[] = [
    "leftIndexProximal",
    "leftMiddleProximal",
    "leftRingProximal",
  ];
  // Stops at 0 and 1 around a pass at 0.5: every bone is read once from each
  // shape that names it, and never from the open shape that omits it.
  for (const count of [1, 3]) {
    weightReads = 0;
    angleReads.clear();
    const named: readonly AutoMovieHumanoidBone[] = fingers.slice(0, count);
    const half: Partial<Record<AutoMovieHumanoidBone, [number, number, number]>> = {};
    const closed: Partial<Record<AutoMovieHumanoidBone, [number, number, number]>> = {};
    for (const bone of named) {
      half[bone] = [10, 0, 0];
      closed[bone] = [20, 0, 0];
    }
    const tracks: ReturnType<typeof digitTracks> = digitTracks(
      [
        { time: 0, joints: {} },
        { time: 0.5, joints: counted(half) },
        { time: 1, joints: counted(closed) },
      ],
      weight,
      window,
    );
    assert.equal(tracks.length, count);
    assert.equal(weightReads, 1);
    assert.deepEqual(
      [...angleReads.entries()].sort(([a], [b]) => a.localeCompare(b)),
      [...named].sort().map((bone: AutoMovieHumanoidBone) => [bone, 2]),
    );
  }
});

test("a prepared grip keeps its angles after the shape changes and a new grip takes the change", () => {
  const weight: AutoMovieCoreMotionKeyCurve.IKey[] = [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, value: 1 },
  ];
  const window: { start: number; end: number } = { start: 0, end: 1 };
  const angles: [number, number, number] = [40, 0, 0];
  const shapes: IDigitKey[] = [
    { time: 0, joints: {} },
    { time: 1, joints: { leftMiddleProximal: angles } },
  ];
  const before: ReturnType<typeof digitTracks> = digitTracks(shapes, weight, window);
  const read: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(before[0]!.angles);
  // A minimum-jerk stop pair passes half its travel at the midpoint.
  assert.ok(nclose(read(0.5).x, 20, 1e-9));
  assert.ok(nclose(read(1).x, 40, 1e-9));
  angles[0] = 90;
  assert.ok(nclose(read(0.5).x, 20, 1e-9));
  assert.ok(nclose(prepareReadPreparedVector(before[0]!.angles)(1).x, 40, 1e-9));
  const after: ReturnType<typeof digitTracks> = digitTracks(shapes, weight, window);
  assert.ok(nclose(prepareReadPreparedVector(after[0]!.angles)(0.5).x, 45, 1e-9));
  assert.ok(nclose(prepareReadPreparedVector(after[0]!.angles)(1).x, 90, 1e-9));
});
