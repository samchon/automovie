import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { planEquineCampOut } from "./planEquineCampOut";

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

const CUE: AutoMovieArchetypeEquineComfortCue.ICamp = {
  kind: "camp",
  from: 0,
  entry: 2,
  hold: 1,
  exit: 2,
};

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

function anchor(limb: EquineBodyPoseLimb): IAutoMovieVector3 {
  if (limb.kind !== "placed") throw new Error("a camping hoof never folds");
  return limb.anchor;
}

describe("planEquineCampOut", (): void => {
  const plan: IEquineStanceRowsPlan = planEquineCampOut(BODY, START, CUE);

  test("lowers the hindquarters about the shoulders before any hoof moves", (): void => {
    const lowered: IEquineBodyPoseGoal = plan.goal(0.2);
    near(
      pointEquineBodyPose(lowered.trunk, { x: 0, y: 1.25, z: 0.625 }),
      { x: 0, y: 1.25, z: 0.625 },
    );
    // Each hip comes within 0.97 m of its ankle stepped 0.2 m back.
    for (const x of [0.25, -0.25]) {
      const hip: IAutoMovieVector3 = pointEquineBodyPose(lowered.trunk, {
        x,
        y: 1.25,
        z: -0.625,
      });
      assert.ok(
        AutoMovieEngineVector3.distance(hip, { x, y: 0.25, z: -0.825 }) <=
          0.97 + 1e-12,
      );
    }
    near(anchor(lowered.limbs.leftHind), START.anchors.leftHind);
  });

  test("steps each hind back in turn, the left first, the fores staying", (): void => {
    assert.deepEqual(
      plan.events.map((event: IEquineStanceRowsEvent): string => event.label),
      ["leftHindOff", "leftHindOn", "rightHindOff", "rightHindOn"],
    );
    const midway: IEquineBodyPoseGoal = plan.goal(0.6);
    near(anchor(midway.limbs.leftHind), { x: 0.25, y: 0, z: -0.825 });
    near(anchor(midway.limbs.rightHind), START.anchors.rightHind);
    const camped: IEquineBodyPoseGoal = plan.goal(1);
    near(anchor(camped.limbs.leftHind), { x: 0.25, y: 0, z: -0.825 });
    near(anchor(camped.limbs.rightHind), { x: -0.25, y: 0, z: -0.825 });
    near(anchor(camped.limbs.leftFore), START.anchors.leftFore);
    assert.equal(plan.end, START);
  });

  test("keys the lowering, then each hind's release, mid-swing and landing", (): void => {
    // Each hind fills half of the 0.8 left after the lowering.
    assert.equal(plan.keys.length, 7);
    for (const [index, key] of plan.keys.entries()) {
      const k: number = Math.floor((index - 1) / 3);
      const j: number = (index - 1) % 3;
      const want: number =
        index === 0
          ? 0.2
          : 0.2 + (k + (j === 0 ? 0.35 : j === 1 ? 0.675 : 1)) * 0.4;
      assert.ok(Math.abs(key - want) < 1e-12, `key ${index}`);
    }
  });
});
