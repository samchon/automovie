import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGrip } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Place a hand on a moving round handle through the public authoring SDK.
 *
 * Scenarios:
 * 1. A handle along world X holds the grip at its centre.
 * 2. A translated handle turned onto world Y admits an interior shoulder
 *    projection and clamps projections past either end.
 * 3. Reading the first pose again gives the same placement and its own socket.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines how the handle moves and where its finite bar should stop a sliding grip.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the package entry point and reconstructs the world contact and roll axis from its limb target.
 * @evidence contracts/development/testing.md#independent-expectations The expected world axis and contact positions come from the authored geometry and explicit projections.
 */
export async function test_motions_authoring_grip_cylinder(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const grip = AutoMovieMotionHumanGrip.prepareCylinder(body, "left");
  const centre: IAutoMovieVector3 = { x: 0.23, y: 1.06, z: -0.17 };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const horizontal: IAutoMovieMotionHumanGrip.ICylinderTarget = grip(
    centre,
    identity,
  );
  TestValidator.predicate(
    "the anatomical socket is away from the wrist",
    AutoMovieEngineVector3.length(horizontal.contact) > 0,
  );
  inspect(horizontal, centre, { x: 1, y: 0, z: 0 });

  const moved: IAutoMovieVector3 = { x: -0.31, y: 1.19, z: 0.21 };
  const quarter: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  for (const [shoulder, expected] of [
    [moved.y + 0.7, moved.y + 0.2],
    [moved.y + 0.07, moved.y + 0.07],
    [moved.y - 0.7, moved.y - 0.2],
  ] as const)
    inspect(
      grip(moved, quarter, {
        shoulder: { x: 0.41, y: shoulder, z: 0.53 },
        length: 0.4,
      }),
      { ...moved, y: expected },
      { x: 0, y: 1, z: 0 },
    );

  const again: IAutoMovieMotionHumanGrip.ICylinderTarget = grip(
    centre,
    identity,
  );
  TestValidator.equals("returning to a prior handle frame", again, horizontal);
  TestValidator.predicate(
    "independent socket",
    again.contact !== horizontal.contact,
  );

  function inspect(
    goal: IAutoMovieMotionHumanGrip.ICylinderTarget,
    expected: IAutoMovieVector3,
    axis: IAutoMovieVector3,
  ): void {
    const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
    );
    TestValidator.predicate(
      "the anatomical grip meets the selected point on the handle",
      AutoMovieEngineVector3.distance(world, expected) < 1e-12,
    );
    TestValidator.equals("roll freedom", goal.freedom.type, "cylinder");
    const worldAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      goal.rotation,
      goal.freedom.axis,
    );
    TestValidator.predicate(
      "the roll axis follows the handle",
      AutoMovieEngineVector3.distance(worldAxis, axis) < 1e-12,
    );
  }
}
