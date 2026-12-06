import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { PhysicalSupportFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalSupportFixtures";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalContactSupportGoals } from "./preparePhysicalContactSupportGoals";

const RATE = 120;
const TIME = 1 / RATE;
const FLOOR = 0;
const TOLERANCE = 0.0001;

describe("preparePhysicalContactSupportGoals", () => {
  it("keeps the authored endpoint plus the accepted recovery offset on a planted patch", () => {
    const { body, limb, state, target, planted } = setup();
    const before = structuredClone({ body, state });
    const goal = preparePhysicalContactSupportGoals(body, FLOOR, TOLERANCE, RATE)(target, TIME, 1, state).find(
      (g) => g.bone === limb.bone,
    )!;
    vector(goal.point, planted);
    assert.ok(goal.patch?.contacts.includes(limb.bone));
    assert.deepEqual({ body, state }, before);
  });

  it("keeps reserved, moving and elevated endpoints without claiming planted contact", () => {
    const { body, limb, state, target, planted } = setup();
    const goalsOf = preparePhysicalContactSupportGoals(body, FLOOR, TOLERANCE, RATE);
    const read = () => goalsOf(target, TIME, 1, state).find((g) => g.bone === limb.bone)!;
    target.unavailableSupports = [limb.bone];
    const reserved = read();
    assert.equal(reserved.patch, undefined);
    vector(reserved.point, planted);
    target.unavailableSupports = [];
    // The previous sample 0.1 m above the plane: the endpoint is arriving.
    body.targets[0]!.segments[limb.bone]!.position.y += 0.1;
    const moving = read();
    assert.equal(moving.patch, undefined);
    vector(moving.point, planted);
    // Both samples 0.1 m above the plane: a stationary elevated endpoint.
    target.segments[limb.bone]!.position.y += 0.1;
    const stationary = read();
    assert.equal(stationary.patch, undefined);
    vector(stationary.point, { ...planted, y: planted.y + 0.1 });
  });

  it("keeps independent local endpoint policies on the same bone apart", () => {
    const { body, limb, pattern, state, target, planted } = setup();
    const tracked: IAutoMoviePhysicalSimulationInput.IBody = {
      ...body,
      supportTracking: {
        pattern: { ...pattern, limbs: [{ ...limb, localPoint: { x: 0.005, y: 0, z: 0 } }] },
        stiffness: 1,
        damping: 1,
        maximumForce: 1,
      },
    };
    target.supportStrength = { [limb.bone]: 1 };
    const goals = preparePhysicalContactSupportGoals(tracked, FLOOR, TOLERANCE, RATE)(target, TIME, 1, state).filter(
      (g) => g.bone === limb.bone,
    );
    assert.equal(goals.length, 2);
    vector(goals[0]!.point, planted);
    vector(goals[1]!.point, { ...planted, x: planted.x + 0.005 });
  });
});

function setup() {
  const body = PhysicalSupportFixtures.body(PhysicalModelFixtures.quadrupod(), TIME);
  const pattern = body.balance!.pattern;
  const limb = pattern.limbs[0]!;
  const state: IAutoMoviePhysicalRecoveryState = {
    last: "supported",
    steps: [],
    offsets: { [limb.bone]: { x: 0.02, y: 0, z: 0 } },
  };
  const target = body.targets[1]!;
  // The quadrupod's planted endpoint is the authored bone origin, moved by the
  // accepted 0.02 m recovery offset.
  const point: IAutoMovieVector3 = target.segments[limb.bone]!.position;
  const planted: IAutoMovieVector3 = { ...point, x: point.x + 0.02 };
  return { body, pattern, limb, state, target, planted };
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-9, `${key}: ${actual[key]} vs ${expected[key]}`);
}
