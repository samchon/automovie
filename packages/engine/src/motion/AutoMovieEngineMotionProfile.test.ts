import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionProfile as Profile } from "../index";

const START = 4;
const TOLERANCE = 1e-9;

describe("AutoMovieEngineMotionProfile.transfer", () => {
  test("synchronizes signed axes and retains owned endpoint derivatives on a rewind", () => {
    const rise: Profile.ITransferJoint = {
      from: { value: 0, rate: 0.5, acceleration: 0.5 },
      to: { value: 7 / 12, rate: 0.5, acceleration: -0.5 },
      rate: 1,
      acceleration: 1,
      jerk: 1,
    };
    const fall: Profile.ITransferJoint = {
      from: { value: 6, rate: -1, acceleration: -1 },
      to: { value: 6 - 7 / 6, rate: -1, acceleration: 1 },
      rate: 2,
      acceleration: 2,
      jerk: 2,
    };
    const plan = transfer({ start: START, joints: [rise, fall], synchronize: "phase" });
    // An acceleration change of one at unit jerk takes one second.
    near(plan.end, 5);
    arrivals(plan, [5, 5]);
    const first = plan.at(0);
    const second = plan.at(1);
    state(second(4.5), 6 - 7 / 12, -1.25, 0);
    state(first(5), 7 / 12, 0.5, -0.5);
    state(first(4.5), 7 / 24, 0.625, 0);
    state(first(4), 0, 0.5, 0.5);
    state(second(6), 6 - 7 / 6, -1, 1);
    rise.from.rate = 0;
    state(first(4), 0, 0.5, 0.5);
    state(first(4.5), 7 / 24, 0.625, 0);

    const time = Profile.transfer({ start: START, duration: 0.75, joints: [fall] });
    assert.ok(!time.success);
    assert.equal(time.type, "duration");
    assert.equal(time.feasible?.type, "range");
    near(time.feasible?.minimum ?? Infinity, 1);

    const phase = Profile.transfer({
      start: START,
      synchronize: "phase",
      joints: [fall, { ...fall, to: { ...fall.to, rate: -0.75 } }],
    });
    assert.ok(!phase.success);
    assert.equal(phase.type, "phase");
  });

  test("owns the blocked interval and allows an independent axis to arrive earlier", () => {
    const loop = joint(0, 0, 1);
    loop.from.rate = 1;
    const stationary = joint(2, 2);
    const request: Profile.ITransfer = {
      start: START,
      duration: 2,
      joints: [loop, stationary],
    };
    const immediate = transfer({ start: START, joints: [loop] });
    assert.equal(immediate.end, START);
    const synchronized = transfer(request);
    near(synchronized.end, 10);
    arrivals(synchronized, [10, 10]);
    const read = synchronized.at(0);
    state(read(7), 0, -1, 0);
    state(read(5), 5 / 6, 0.5, -1);
    state(read(9), -5 / 6, 0.5, 1);
    state(read(10), 0, 1, 0);
    state(synchronized.at(1)(8), 2, 0, 0);
    const independent = transfer({ ...request, synchronize: "none" });
    arrivals(independent, [10, 6]);
  });

  test("keeps the signed axis ratio during a straight phase transfer", () => {
    const plan = transfer({
      start: 5,
      synchronize: "phase",
      joints: [joint(0, 1), joint(1, -1)],
    });
    near(plan.at(1)(6).value - 1, -2 * plan.at(0)(6).value);
  });

  test("matches the Ruckig moving-boundary case and refuses the intervening excursion", () => {
    const reversal = joint(-2, -3, 0.3);
    const plan = transfer({ start: 5, joints: [joint(0, 1), reversal, joint(0, 2)] });
    near(plan.end, 9);
    arrivals(plan, [9, 9, 9]);
    near(plan.at(1)(9).value, -3);
    near(plan.at(1)(9).rate, 0.3);
    const incoming = plan.at(1)(8.999);
    assert.ok(nclose(incoming.rate, 0.3, 1e-6));
    assert.ok(incoming.value < -3);

    const result = Profile.transfer({ start: 5, joints: [{ ...reversal, minimum: -3 }] });
    assert.ok(!result.success);
    assert.equal(result.type, "bounds");
    assert.ok(result.value < -3);
  });

  test("rejects an inter-knot extremum outside the requested limits", () => {
    const loop = joint(0, 0, 1);
    loop.from.rate = 1;
    const result = Profile.transfer({
      start: START,
      duration: 2,
      joints: [{ ...loop, minimum: -0.9, maximum: 0.9 }],
    });
    assert.ok(!result.success);
    assert.equal(result.type, "bounds");
    near(result.value, -23 / 24);
  });
});

function joint(from: number, to: number, closingRate = 0): Profile.ITransferJoint {
  return {
    from: { value: from, rate: 0, acceleration: 0 },
    to: { value: to, rate: closingRate, acceleration: 0 },
    rate: 1,
    acceleration: 1,
    jerk: 1,
  };
}

function transfer(props: Profile.ITransfer): Profile.ITransferPlan {
  const result = Profile.transfer(props);
  assert.ok(result.success);
  return result.value;
}

function arrivals(plan: Profile.ITransferPlan, expected: readonly number[]): void {
  assert.equal(plan.arrivals.length, expected.length);
  for (const [i, time] of plan.arrivals.entries()) near(time, expected[i]!);
}

function state(
  actual: Profile.ITransferState,
  value: number,
  rate: number,
  acceleration: number,
): void {
  near(actual.value, value);
  near(actual.rate, rate);
  near(actual.acceleration, acceleration);
}

function near(actual: number, expected: number): void {
  assert.ok(nclose(actual, expected, TOLERANCE), `Expected ${expected}, read ${actual}`);
}
