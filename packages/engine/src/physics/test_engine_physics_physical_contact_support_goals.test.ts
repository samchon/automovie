import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { PhysicalModelFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { PhysicalSupportFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalSupportFixtures";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Native coupled fitting retains original support intent and the correct
 * optional plane authority.
 *
 * Scenarios:
 *
 * 1. Stationary primitive patches carry their declared geometry and original
 *    endpoint XYZ, including accepted recovery offsets.
 * 2. Reserved, moving and stationary elevated endpoints keep their path without
 *    claiming planted contact.
 * 3. Independent policies on the same bone retain different local endpoints; no
 *    fitted output is rebound as a goal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies when a stationary support declares a plane, how original local endpoints are retained, and how recovery translation adjusts them.
 * @evidence contracts/development/testing.md#behavioral-verification Builds goals for planted, reserved, moving and elevated endpoints and fits distinct policies on one bone.
 * @evidence contracts/development/testing.md#independent-expectations Authored endpoint and accepted translation determine the final goal independently of the fitted pose. The unplanted cases retain their path without gaining a plane.
 */
export function test_engine_physics_physical_contact_support_goals(): void {
  const profile: IAutoMoviePhysicalProfile = PhysicalModelFixtures.quadrupod();
  const rate: number = 120;
  const time: number = 1 / rate;
  const floor: number = 0;
  const tolerance: number = 0.0001;
  const body: IAutoMoviePhysicalSimulationInput.IBody =
    PhysicalSupportFixtures.body(profile, time);
  const pattern: NonNullable<
    IAutoMoviePhysicalSimulationInput.IBody["balance"]
  >["pattern"] = body.balance!.pattern;
  const limb: (typeof pattern.limbs)[number] = pattern.limbs[0]!;
  const state: IAutoMoviePhysicalRecoveryState = {
    last: "supported",
    steps: [],
    offsets: { [limb.bone]: { x: 0.02, y: 0, z: 0 } },
  };
  const target: IAutoMoviePhysicalSimulationInput.ITarget = body.targets[1]!;
  const original: string = JSON.stringify({ body, state });
  const goalsOf = AutoMovieEnginePhysics.preparePhysicalContactSupportGoals(
    body,
    floor,
    tolerance,
    rate,
  );
  const initial = goalsOf(target, time, 1, state);
  const atLimb = (goal: (typeof initial)[number]): boolean =>
    goal.bone === limb.bone;
  const selected = initial.find(atLimb)!;
  // The quadrupod's planted endpoint is the authored bone origin.
  const point: IAutoMovieVector3 = target.segments[limb.bone]!.position;
  const planted: IAutoMovieVector3 = { ...point, x: point.x + 0.02 };
  TestValidator.predicate(
    "original endpoint plus accepted translation survives coupled fitting",
    vclose(selected.point, planted) &&
      selected.patch !== undefined &&
      selected.patch.contacts.includes(limb.bone),
  );
  assert.equal(JSON.stringify({ body, state }), original);

  target.unavailableSupports = [limb.bone];
  const reserved = goalsOf(target, time, 1, state).find(atLimb)!;
  assert.equal(reserved.patch, undefined);
  TestValidator.predicate(
    "reserved endpoint retains XYZ",
    vclose(reserved.point, planted),
  );

  target.unavailableSupports = [];
  const previous = body.targets[0]!.segments[limb.bone]!;
  const current = target.segments[limb.bone]!;
  const elevated: IAutoMovieVector3 = { ...planted, y: planted.y + 0.1 };
  previous.position.y += 0.1;
  const moving = goalsOf(target, time, 1, state).find(atLimb)!;
  assert.equal(moving.patch, undefined);
  TestValidator.predicate(
    "moving endpoint arriving at the plane retains XYZ",
    vclose(moving.point, planted),
  );
  current.position.y += 0.1;
  const stationary = goalsOf(target, time, 1, state).find(atLimb)!;
  assert.equal(stationary.patch, undefined);
  TestValidator.predicate(
    "stationary elevated endpoint retains XYZ",
    vclose(stationary.point, elevated),
  );
  TestValidator.predicate(
    "earlier goal retains XYZ",
    vclose(selected.point, planted),
  );
  previous.position.y -= 0.1;
  current.position.y -= 0.1;

  const tracked: IAutoMoviePhysicalSimulationInput.IBody = {
    ...body,
    supportTracking: {
      pattern: {
        ...pattern,
        limbs: [{ ...limb, localPoint: { x: 0.005, y: 0, z: 0 } }],
      },
      stiffness: 1,
      damping: 1,
      maximumForce: 1,
    },
  };
  target.supportStrength = { [limb.bone]: 1 };
  const trackedGoalsOf =
    AutoMovieEnginePhysics.preparePhysicalContactSupportGoals(
      tracked,
      floor,
      tolerance,
      rate,
    );
  const independent = trackedGoalsOf(target, time, 1, state).filter(atLimb);
  TestValidator.predicate(
    "independent local endpoint policies are not conflated",
    independent.length === 2 &&
      vclose(independent[0]!.point, planted) &&
      vclose(independent[1]!.point, {
        ...planted,
        x: planted.x + 0.005,
      }),
  );
}
