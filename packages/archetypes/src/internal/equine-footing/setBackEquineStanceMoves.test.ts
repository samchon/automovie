import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { setBackEquineStanceMoves } from "./setBackEquineStanceMoves";

/** Each limb's rest chain, hip to hoof, straight down at its corner. */
function column(x: number, z: number): readonly IAutoMovieVector3[] {
  return [1.25, 0.875, 0.5, 0.25, 0].map(
    (y: number): IAutoMovieVector3 => ({ x, y, z }),
  );
}

const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: {
    leftFore: column(0.25, 0.625),
    rightFore: column(-0.25, 0.625),
    leftHind: column(0.25, -0.625),
    rightHind: column(-0.25, -0.625),
  },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (): readonly IAutoMovieVector3[] => [],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

const CUE: AutoMovieArchetypeEquineStanceCue.ISetBack = {
  kind: "setBack",
  pitch: 30,
  from: 0,
  entry: 1,
  hold: 1,
  exit: 1,
};

const SHOULDERS: IAutoMovieVector3 = { x: 0, y: 1.25, z: 0.625 };
const HIPS: IAutoMovieVector3 = { x: 0, y: 1.25, z: -0.625 };

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) < 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("setBackEquineStanceMoves", (): void => {
  const plan: IEquineStanceRowsPlan = setBackEquineStanceMoves(
    BODY,
    START,
    CUE,
  );

  test("sinks the hips about the planted shoulders through the share of its pitch", (): void => {
    // The hips lie 1.25 m behind the shoulders: a turn of θ drops them by
    // 1.25 sin θ and draws them 1.25 (1 − cos θ) forward.
    const cases: readonly (readonly [number, number])[] = [
      [0, 0],
      [0.5, 15],
      [1, 30],
    ];
    for (const [share, degrees] of cases) {
      const goal: IEquineBodyPoseGoal = plan.goal(share);
      const radians: number = (degrees * Math.PI) / 180;
      near(pointEquineBodyPose(goal.trunk, SHOULDERS), SHOULDERS);
      near(pointEquineBodyPose(goal.trunk, HIPS), {
        x: 0,
        y: 1.25 - 1.25 * Math.sin(radians),
        z: 0.625 - 1.25 * Math.cos(radians),
      });
    }
  });

  test("stands up again as it sat down, every hoof planted, ending where it began", (): void => {
    near(
      pointEquineBodyPose(plan.goal(1.5).trunk, HIPS),
      pointEquineBodyPose(plan.goal(0.5).trunk, HIPS),
    );
    near(pointEquineBodyPose(plan.goal(2).trunk, HIPS), HIPS);
    assert.deepEqual(plan.goal(1).limbs.leftHind, {
      kind: "placed",
      anchor: START.anchors.leftHind,
      fold: 0,
    });
    assert.deepEqual(plan.end, START);
    assert.notEqual(plan.end, START);
    assert.deepEqual(plan.keys, [0.5, 1, 1.5, 2]);
    assert.deepEqual(plan.events, []);
  });
});
