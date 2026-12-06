import { AutoMovieEngineMotionFrame } from "@automovie/engine";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Two parents pick up the same child at x=3 and travel in opposite directions.
 * @evidence contracts/development/testing.md#behavioral-verification Reads rigid endpoints, a continuous handoff, and the free child's frame.
 * @evidence contracts/development/testing.md#independent-expectations The candidate positions are 3+t and 3-t. With weights 1-t and t their mean is 3+t-2t².
 */
export function test_engine_motion_frame_attach(): void {
  const frame = (x: number) => ({
    position: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const result = AutoMovieEngineMotionFrame.attach({
    child: () => frame(3),
    time: 0,
    parents: [
      { frame: (t) => frame(10 + t), weight: (t) => Math.max(0, 1 - t) },
      { frame: (t) => frame(-t), weight: (t) => t <= 1 ? Math.max(0, t) : 0 },
    ],
  });
  if (!result.success) throw new Error(result.fix);
  for (const t of [1, 0.51, 0.5, 0.49, 0, 0.5])
    if (!nclose(result.value.transform(t).position.x, 3 + t - 2 * t * t))
      throw new Error("Weighted parent displacement differs from its ramp.");
  if (result.value.transform(2).position.x !== 3)
    throw new Error("The released child must follow its own frame.");

  const quarterTurn = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const turning = AutoMovieEngineMotionFrame.attach({
    child: () => frame(0),
    time: 0,
    parents: [
      { frame: () => frame(0), offset: frame(0), weight: (t) => 1 - t },
      {
        frame: () => ({ ...frame(0), rotation: quarterTurn }),
        offset: frame(2),
        weight: (t) => t,
      },
    ],
  });
  if (!turning.success) throw new Error(turning.fix);
  const rigid = turning.value.transform(1);
  if (!nclose(rigid.position.x, 0) || !nclose(rigid.position.y, 2))
    throw new Error("The parent quarter-turn must rotate the local offset.");
  // For weights 3:1 and rotations 0 and 90 degrees, the mean angle is atan(1/3).
  const mean = turning.value.transform(0.25).rotation;
  if (!nclose(2 * mean.z * mean.w, 1 / Math.sqrt(10)))
    throw new Error("The weighted mean must maximize the quaternion quadratic form.");
}
