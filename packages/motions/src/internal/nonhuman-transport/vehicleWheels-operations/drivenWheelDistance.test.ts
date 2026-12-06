import type {
  IAutoMovieEntity,
  IAutoMovieMotionTrajectory,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareVehicleWheels } from "./prepareVehicleWheels";

const rest: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const vehicle: IAutoMovieEntity<"body" | "driven" | "free"> = {
  id: "two-wheels",
  profile: null,
  rig: {
    id: "two-wheels",
    bones: [
      { bone: "body", parent: null, rest, joint: { type: "fixed" } },
      {
        bone: "driven",
        parent: "body",
        rest: { ...rest, translation: { x: 1, y: 0, z: 0 } },
        joint: {
          type: "revolute",
          axis: { x: 1, y: 0, z: 0 },
          limit: { type: "range", min: 0, max: 360 },
        },
      },
      {
        bone: "free",
        parent: "body",
        rest: { ...rest, translation: { x: -1, y: 0, z: 0 } },
        joint: { type: "continuous", axis: { x: 1, y: 0, z: 0 } },
      },
    ],
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [],
};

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
    placement: { ...rest, translation: { x: 0, y: 0, z: progress } },
  };
}

const trajectory: IAutoMovieMotionTrajectory.IPlan = {
  kind: "plan",
  trajectory: {
    kind: "timed",
    samples: [
      { time: 0, x: 0, z: 0 },
      { time: 2, x: 0, z: 4 },
      { time: 5, x: 0, z: -2 },
    ],
  },
  length: 10,
  end: 5,
  peak: 2,
  instants: [],
  bends: [],
  legSpans: [],
  steps: [],
  easements: [],
  knots: [0, 2, 5],
  profile: null,
  when: (distance: number): number => distance / 2,
  at: state,
};

test("preserves the selected wheel's signed metres independently of its wrapped angle", () => {
  // Each wheel moves 2 m per turn. The driven wheel wraps as a revolute
  // joint. The other reports the continuous angle and no signed distance.
  const wheels = prepareVehicleWheels(
    vehicle,
    [{ spin: "driven", radius: 1 / Math.PI }, { spin: "free", radius: 1 / Math.PI }],
    0,
    trajectory,
  );
  for (const [second, distance, wrapped, continuous] of [
    [4.5, -1, 180, -180],
    [1.25, 2.5, 90, 450],
    [0, 0, 0, 0],
    [1.25, 2.5, 90, 450],
  ] as const) {
    const sample = wheels.sample(second, state(second));
    const [selected, other] = wheels.spins(sample, "driven");
    assert.ok(selected && other);
    assert.equal(selected.link, "driven");
    assert.equal(selected.distance, distance);
    assert.ok(Math.abs(selected.degrees - wrapped) <= 1e-12);
    assert.equal(other.link, "free");
    assert.ok(!("distance" in other));
    assert.ok(Math.abs(other.degrees - continuous) <= 1e-12);
    assert.ok(wheels.spins(sample).every((spin) => !("distance" in spin)));
  }
  assert.deepEqual(wheels.spins(undefined, "driven"), []);
});
