import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareVehicleBeltRolls } from "./prepareVehicleBeltRolls";
import { prepareVehicleRollGrid } from "./prepareVehicleRollGrid";
import { prepareVehicleWheelRoll } from "./prepareVehicleWheelRoll";

function state(second: number): IAutoMovieMotionTrajectory.IState {
  const progress: number = second < 2 ? 2 * second : 8 - 2 * second;
  return {
    distance: 2 * second,
    speed: 2,
    acceleration: 0,
    jerk: 0,
    progress,
    grade: 0,
    curvature: 0,
    curvatureRate: 0,
    curvatureSecond: 0,
    reverse: second >= 2,
    placement: {
      translation: { x: 0, y: 0, z: progress },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function straightReversal(
  at: IAutoMovieMotionTrajectory.IPlan["at"],
): IAutoMovieMotionTrajectory.IPlan {
  return {
    kind: "plan",
    trajectory: {
      kind: "timed",
      samples: [
        { time: 0, x: 0, z: 0 },
        { time: 2, x: 0, z: 4 },
        { time: 4, x: 0, z: 0 },
      ],
    },
    length: 8,
    end: 4,
    peak: 2,
    instants: [],
    bends: [],
    legSpans: [],
    steps: [],
    easements: [],
    knots: [0, 2, 4],
    profile: null,
    when: (distance: number): number => distance / 2,
    at,
  };
}

function close(actual: number, expected: number): void {
  // The quadrature integrates a constant for each direction. Allow rounding
  // in its weights and accumulated prefixes, with the values here in metres.
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} != ${expected}`);
}

test("shares sampled trajectory states when preparing and reading several rolls", () => {
  const interior: number[] = [];
  const grid = prepareVehicleRollGrid(
    straightReversal((second: number): IAutoMovieMotionTrajectory.IState => {
      if (0 < second && second < 4) interior.push(second);
      return state(second);
    }),
  );
  const preparedReads: number = grid.pieces.reduce(
    (count, piece) => count + piece.nodes.length,
    0,
  );
  assert.ok(preparedReads > 0);
  assert.equal(interior.length, preparedReads);

  const near = prepareVehicleWheelRoll(grid, () => 0.5);
  const far = prepareVehicleWheelRoll(grid, () => 1.5);
  const belts = prepareVehicleBeltRolls(grid, () => ({ left: -0.5, right: 2 }));
  assert.equal(interior.length, preparedReads);

  const sample = grid.sample(3.125, state(3.125));
  assert.equal(interior.length, preparedReads + sample.nodes.length);
  // Four metres forward and 2.25 m back leave 1.75 m of signed travel.
  close(near.roll.atSample(sample), 0.875);
  close(far.roll.atSample(sample), 2.625);
  const [left, right] = belts.rollAtSample(sample);
  close(left, -0.875);
  close(right, 3.5);
  assert.equal(interior.length, preparedReads + sample.nodes.length);

  const end = grid.sample(5, state(4));
  assert.equal(end.terminal, true);
  close(far.roll.atSample(end), 0);
  assert.equal(interior.length, preparedReads + sample.nodes.length);
  close(far.roll.atSample(sample), 2.625);
});

test("keeps covered wheel and belt distances increasing through a reversal", () => {
  const grid = prepareVehicleRollGrid(straightReversal(state));
  const wheel = prepareVehicleWheelRoll(grid, () => 1.5);
  const { covered: [left, right] } = prepareVehicleBeltRolls(
    grid,
    () => ({ left: -0.5, right: 2 }),
  );
  close(wheel.roll.at(3), 3);
  close(wheel.covered.at(3), 9);
  close(wheel.covered.when(9), 3);
  assert.equal(wheel.roll.rate(3), -3);
  assert.equal(wheel.covered.rate(3), 3);
  assert.equal(wheel.covered.rate(4), 0);
  close(wheel.covered.at(5), 12);
  close(left.at(3), 3);
  close(right.at(3), 12);
  close(left.when(3), 3);
  close(right.when(12), 3);
});
