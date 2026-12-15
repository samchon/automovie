import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GRASP_USE_TILTS } from "../grasp/GRASP_USE_TILTS";
import { prepareHumanGraspReachAround } from "../grasp/prepareHumanGraspReachAround";
import { iterateHeldSupportStations } from "./iterateHeldSupportStations";

const GRIP: IAutoMovieMotionHumanGrasp.ITarget = {
  point: { x: 3, y: 1, z: 0 },
  axis: { x: 0, y: 0, z: 1 },
  approach: { x: 0, y: -1, z: 0 },
  grip: "power",
  width: 0.02,
  colliders: [],
};

test("tries the authored grip before its nearer and farther support stations", (): void => {
  const points = Array.from(
    new Map(
      Array.from(
        iterateHeldSupportStations(GRIP, 0.8),
        ({ station, grip }) => [station, grip.point] as const,
      ),
    ).values(),
  );
  assert.deepEqual(points, [
    { x: 3, y: 1, z: 0 },
    { x: 3, y: 1, z: -0.2 },
    { x: 3, y: 1, z: 0.2 },
    { x: 3, y: 1, z: -0.4 },
    { x: 3, y: 1, z: 0.4 },
  ]);
});

test("keeps a point grip at its authored place for every attempted tilt", (): void => {
  const attempts = Array.from(iterateHeldSupportStations(GRIP, 0));
  assert.ok(attempts.length > 1);
  for (const { station, grip } of attempts) {
    assert.equal(station, 0);
    assert.equal(grip, GRIP);
  }
});

test("shares ordered turns across tilts only at one station of one presentation", (): void => {
  const attempts = Array.from(iterateHeldSupportStations(GRIP, 0.8));
  assert.equal(attempts.length, 5 * GRASP_USE_TILTS.length);
  for (let i = 0; i < attempts.length; i += GRASP_USE_TILTS.length) {
    const { grip, frames } = attempts[i]!;
    const around = prepareHumanGraspReachAround(grip);
    const step: number = i === 0 ? 15 : 7.5;
    assert.equal(frames.length, 180 / step + 1);
    for (const [index, frame] of frames.entries())
      assert.deepEqual(frame, around(-90 + step * index));
    for (const [index, tilt] of GRASP_USE_TILTS.entries()) {
      const attempt = attempts[i + index]!;
      assert.equal(attempt.tilt, tilt);
      assert.equal(attempt.frames, frames);
      assert.equal(attempt.last, index === GRASP_USE_TILTS.length - 1);
    }
  }
  const moved = { ...GRIP, point: { x: 4, y: 1, z: 0 } };
  const next = Array.from(iterateHeldSupportStations(moved, 0));
  assert.notEqual(next[0]!.frames, attempts[0]!.frames);
  for (const frame of next[0]!.frames) assert.deepEqual(frame.point, moved.point);
});
