import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile as P,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalSupportFit,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "../index";
import {
  PhysicalModelFixtures,
} from "../internal/test/engine/PhysicalModelFixtures";

/** One candidate fit: placements and per-endpoint metre residuals. */
type Candidate = {
  targets: Record<string, IAutoMovieRigidTransform>;
  residuals: Record<string, number>;
};

describe("AutoMovieEnginePhysicalSupportFit.prepareChoose", (): void => {
  /**
   * Support fits from different seeds are chosen by the fit's own residual
   * contract, then by continuity with the completed reference.
   *
   * Scenarios:
   *
   * 1. A warm fit trapped 94 mm away from its goal loses to an authored-seed fit
   *    that meets the 1 mm tolerance, although the warm fit is continuous with
   *    the reference. Red: preferring the warm seed carries the trapped solution
   *    forward.
   * 2. When both fits are admissible, the one whose knee is 0.01 rad from the
   *    reference beats the one 0.2 rad away, so an equally valid solution does
   *    not jump. Red: always taking the authored-seed fit jumps by 0.2 rad.
   * 3. Equal continuity keeps the first (authored-seed) candidate; with no
   *    admissible fit the smaller residual wins.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains precedence among fit residual, continuity to the completed reference and stable order for equal candidates.
   * @evidence contracts/development/testing.md#behavioral-verification Selects between authored and warm seed results across feasible, infeasible and equal-continuity cases.
   * @evidence contracts/development/testing.md#independent-expectations The 1 mm tolerance excludes a 94 mm residual. For admitted results, 0.01 rad beats 0.2 rad from the reference. Equal continuity keeps the first and lower residual wins when both fail.
   */
  test("support fits from different seeds are chosen by the fit's own residual contract, then by continuity with the completed reference", (): void => {
    const profile: P = PhysicalModelFixtures.quadrupod();
    const knee: IAutoMoviePhysicalJoint = profile.joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean => joint.child === "lower-0",
    )!;
    const reference: Record<string, IAutoMovieRigidTransform> = bent(0);

    // 1. Admissibility before continuity.
    const fresh: Candidate = {
      targets: bent(0.2),
      residuals: { "support-0": 0.0008 },
    };
    const trapped: Candidate = {
      targets: bent(0.01),
      residuals: { "support-0": 0.094 },
    };
    assert.ok(choose([fresh, trapped]) === fresh, "an admissible authored-seed fit beats a trapped warm fit");

    // 2. Continuity among admissible fits.
    const warm: Candidate = {
      targets: bent(0.01),
      residuals: { "support-0": 0.0009 },
    };
    assert.ok(choose([fresh, warm]) === warm, "the admissible fit closest to the reference wins");

    // 3. Ties keep the first candidate; otherwise the smaller residual wins.
    const twin: Candidate = {
      targets: bent(0.2),
      residuals: { "support-0": 0.0005 },
    };
    assert.ok(choose([fresh, twin]) === fresh, "equal continuity keeps the authored-seed fit");
    const worse: Candidate = {
      targets: bent(0.01),
      residuals: { "support-0": 0.05 },
    };
    assert.ok(choose([worse, trapped]) === worse, "without an admissible fit the smaller residual wins");

    /** Choose with the declared 1 mm tolerance and the knee as continuity joint. */
    function choose(candidates: Candidate[]): Candidate {
      return AutoMovieEnginePhysicalSupportFit.prepareChoose({
        tolerance: 0.001,
        joints: [knee],
      })({ candidates, reference });
    }

    /** Neutral posture with the first knee bent about x. */
    function bent(angle: number): Record<string, IAutoMovieRigidTransform> {
      const poses: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
        profile.segments.map(
          (
            segment: IAutoMoviePhysicalSegment,
          ): [string, IAutoMovieRigidTransform] => [
            segment.bone,
            structuredClone(segment.neutral),
          ],
        ),
      );
      return AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation(knee, [
        "lower-0",
        "support-0",
      ])(
        poses,
        AutoMovieEngineQuaternion.normalize({
          x: Math.tan(angle / 2),
          y: 0,
          z: 0,
          w: 1,
        }),
      );
    }
  });
});
