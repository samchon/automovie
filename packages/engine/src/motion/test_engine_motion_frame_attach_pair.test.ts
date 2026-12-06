import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Read the same weighted attachment with either sign of a parent quaternion.
 *
 * Scenarios:
 * 1. Equal weights give the midpoint across the shorter rotation arc on
 *    either side of a half turn. The frame's rates retain the common parent
 *    travel and turn.
 * 2. Orthogonal parent quaternions with unequal weights select the heavier
 *    rotation. A tie retains a unit maximizer in the parents' span.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the quaternion-sign and half-turn cases, common motion and tie.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public weighted attachment and reads its transform and rates.
 * @evidence contracts/development/testing.md#independent-expectations Equal weights give the midpoint of the shorter arc; for orthogonal quaternions the parents' weights are eigenvalues.
 */
export function test_engine_motion_frame_attach_pair(): void {
  const fixed: IAutoMovieRigidTransform = frame(0, 0);
  const speed: number = Math.PI / 4;
  for (const sign of [1, -1])
    for (const angle of [179.9, 180.1]) {
      const prepared: ReturnType<typeof AutoMovieEngineMotionFrame.attach> =
        AutoMovieEngineMotionFrame.attach({
          child: () => fixed,
          time: 0,
          parents: [
            {
              frame: (t: number): IAutoMovieRigidTransform => frame(t, 45 * t),
              offset: fixed,
              weight: () => Number.MAX_VALUE,
            },
            {
              frame: (t: number): IAutoMovieRigidTransform =>
                frame(t + 2, 45 * t + angle, sign),
              offset: fixed,
              weight: () => Number.MAX_VALUE,
            },
          ],
        });
      if (!prepared.success) throw new Error(prepared.fix);
      for (const t of [1, 0.25, 0.75, 0.25]) {
        const sample = prepared.value.sample(t);
        const shorter: number = angle < 180 ? angle : angle - 360;
        const expected: IAutoMovieRigidTransform = frame(
          t + 1,
          45 * t + shorter / 2,
        );
        TestValidator.predicate(
          `common travel and shorter arc at ${t} for ${sign}, ${angle}`,
          vclose(sample.transform.position, expected.position, 1e-12) &&
            qclose(sample.transform.rotation, expected.rotation, 1e-12) &&
            vclose(sample.velocity, { x: 1, y: 0, z: 0 }, 1e-10) &&
            vclose(sample.angularVelocity, { x: 0, y: speed, z: 0 }, 1e-8),
        );
      }
    }

  const half: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0, z: 0 },
    rotation: { x: 0, y: 1, z: 0, w: 0 },
  };
  const orthogonal: ReturnType<typeof AutoMovieEngineMotionFrame.attach> =
    AutoMovieEngineMotionFrame.attach({
      child: () => fixed,
      time: 0,
      parents: [
        {
          frame: () => fixed,
          offset: fixed,
          weight: (t: number): number => 1 - t,
        },
        { frame: () => half, offset: fixed, weight: (t: number): number => t },
      ],
    });
  if (!orthogonal.success) throw new Error(orthogonal.fix);
  const at = orthogonal.value.transform;
  const tie = at(0.5).rotation;
  TestValidator.predicate(
    "the heavier orthogonal parent wins and the tie stays in their span",
    qclose(at(0.25).rotation, fixed.rotation, 1e-12) &&
      qclose(at(0.75).rotation, half.rotation, 1e-12) &&
      nclose(tie.x, 0, 1e-12) &&
      nclose(tie.z, 0, 1e-12) &&
      nclose(tie.y * tie.y + tie.w * tie.w, 1, 1e-12),
  );
}

/** A frame translating along X and turning about Y. */
function frame(x: number, degrees: number, sign: number = 1): IAutoMovieRigidTransform {
  const half: number = (degrees * Math.PI) / 360;
  return {
    position: { x, y: 0, z: 0 },
    rotation: { x: 0, y: sign * Math.sin(half), z: 0, w: sign * Math.cos(half) },
  };
}
