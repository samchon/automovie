import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalProfile as P,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalFloorChainTarget } from "../index";
import {
  PhysicalPointFixtures,
} from "../internal/test/engine/PhysicalPointFixtures";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalFloorChainTarget.prepareSolve", (): void => {
  /**
   * A real bounded articulation starting exactly on the floor can lift into
   * positive clearance: an exact floor inequality does not pin the requested
   * departure. (The interval rows themselves are unit-tested in
   * test_engine_physics_linearize_interval.)
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains that exact contact against a lower-bound floor permits positive clearance when the bounded articulation lifts.
   * @evidence contracts/development/testing.md#behavioral-verification Fits a carrier and child from neutral positions with a floor at 0.99 m and an independently feasible lifted goal.
   * @evidence contracts/development/testing.md#independent-expectations A unit link can reach x = √0.99 with a 0.1 m rise to y = 1.1. The expected height and converged residual expose an inequality frozen as equality.
   */
  test("a real bounded articulation starting exactly on the floor can lift into positive clearance", (): void => {
    const profile: P = PhysicalPointFixtures.profile();
    const targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
      profile.segments.map(
        (
          segment: IAutoMoviePhysicalSegment,
        ): [string, IAutoMovieRigidTransform] => [
          segment.bone,
          structuredClone(segment.neutral),
        ],
      ),
    );
    const lifted: ReturnType<
      ReturnType<typeof AutoMovieEnginePhysicalFloorChainTarget.prepareSolve>
    > = AutoMovieEnginePhysicalFloorChainTarget.prepareSolve({
      profile,
      chain: ["carrier", "source"],
      contacts: ["source"],
      iterations: 32,
      tolerance: PhysicalTolerance.CONVERGED,
    })({
      targets,
      goal: { x: Math.sqrt(0.99), y: 1.1, z: 0 },
      endpointHeight: 1.1,
      floor: 0.99,
    });
    assert.ok(lifted.residual < PhysicalTolerance.CONVERGED &&
        Math.abs(lifted.targets.source!.position.y - 1.1) <
          PhysicalTolerance.CONVERGED, "an exact floor inequality does not pin the requested departure");
  });
});
