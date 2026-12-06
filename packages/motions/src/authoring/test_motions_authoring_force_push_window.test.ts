import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { AutoMovieMotionHumanForce } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins impulse integration over an action window on the film clock.
 *
 * Scenarios:
 *
 * 1. Include an impulse at the opening and exclude one at the closing.
 * 2. Integrate a constant load of half a second and a linear force.
 * 3. Read world +X as front at yaw 90 and refuse a vertical direction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the time boundaries and body-relative direction.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Force owner for both commands.
 * @evidence contracts/development/testing.md#independent-expectations Derives impulse from a rectangle and a triangle in force-time coordinates.
 */
export async function test_motions_authoring_force_push_window(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}, { subject: "a", yaw: 90 }),
    offset: 8,
  };
  const impulseAt = (time: number, x: number) => ({
    kind: "impulse" as const,
    subject: "a",
    at: "sternum" as const,
    time,
    impulse: { x, y: 0, z: 0 },
  });
  const result = AutoMovieMotionHumanForce.impulse(context, {
    start: 1,
    end: 2,
    pushes: [
      impulseAt(9, 2),
      impulseAt(10, 100),
      {
        kind: "sustained",
        subject: "a",
        at: "sternum",
        start: 8,
        end: 9.5,
        force: { x: 8, y: 0, z: 0 },
      },
      {
        kind: "sustained",
        subject: "a",
        at: "sternum",
        start: 9,
        end: 10,
        force: { type: "rule", read: (t) => ({ x: 0, y: 0, z: 4 * (t - 9) }) },
      },
    ],
  });
  TestValidator.predicate(
    "integrated load gives the expected momentum and velocity",
    result.success &&
      vclose(result.impulse, { x: 6, y: 0, z: 2 }, 1e-9) &&
      nclose(result.velocity.x, 6 / body.massModel.mass, 1e-9) &&
      nclose(result.velocity.z, 2 / body.massModel.mass, 1e-9) &&
      result.height > 0,
  );
  const read = AutoMovieMotionHumanForce.direction(context, {
    impulse: { x: 2, y: 6, z: 0 },
  });
  TestValidator.predicate(
    "world +X is front, and size ignores the vertical component",
    read.success && read.toward === "front" &&
      nclose(read.angle, 0, 1e-9) && nclose(read.size, 2, 1e-9),
  );
  const vertical = AutoMovieMotionHumanForce.direction(context, {
    impulse: { x: 0, y: 6, z: 0 },
  });
  TestValidator.predicate(
    "vertical has no floor heading",
    !vertical.success && vertical.axis === "impulse",
  );
}
