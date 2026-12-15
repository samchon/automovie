import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { planEquineStanceRows } from "./planEquineStanceRows";

import { EQUINE_STANCE_FOLDS } from "./EQUINE_STANCE_FOLDS";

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
  chain: (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    trunk: AutoMovieArchetypeFrame.IMotion,
  ): readonly IAutoMovieVector3[] =>
    BODY.chains[limb].map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        pointEquineBodyPose(trunk, point),
    ),
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

/** The horse turned a quarter to its left, so its forward is world +X. */
const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.625, y: 0, z: -0.25 },
    rightFore: { x: 0.625, y: 0, z: 0.25 },
    leftHind: { x: -0.625, y: 0, z: -0.25 },
    rightHind: { x: -0.625, y: 0, z: 0.25 },
  },
};

const PHASES: AutoMovieArchetypeEquineStanceCue.IPhases = {
  from: 0,
  entry: 1,
  hold: 0,
  exit: 1,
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

describe("planEquineStanceRows", (): void => {
  test("shifts the trunk through its share of the cue's shift in the horse's own frame", (): void => {
    const plan: IEquineStanceRowsPlan = planEquineStanceRows(BODY, START, {
      ...PHASES,
      kind: "shift",
      x: 0.1,
      y: -0.02,
      z: 0.2,
    });
    // The horse's left is world −Z and its forward world +X.
    near(plan.goal(0.5).trunk.translation, { x: 0.1, y: -0.01, z: -0.05 });
    near(plan.goal(1).trunk.translation, { x: 0.2, y: -0.02, z: -0.1 });
    assert.deepEqual(plan.goal(1).trunk.rotation, START.trunk.rotation);
    assert.deepEqual(plan.goal(1).limbs.leftHind, {
      kind: "placed",
      anchor: START.anchors.leftHind,
      fold: 0,
    });
    assert.equal(plan.end, START);
    assert.deepEqual(plan.events, []);
  });

  test("startles down and back, and baulks further back", (): void => {
    const startle: IEquineStanceRowsPlan = planEquineStanceRows(BODY, START, {
      ...PHASES,
      kind: "startle",
    });
    const baulk: IEquineStanceRowsPlan = planEquineStanceRows(BODY, START, {
      ...PHASES,
      kind: "baulk",
    });
    near(startle.goal(1).trunk.translation, { x: -0.06, y: -0.05, z: 0 });
    near(baulk.goal(1).trunk.translation, { x: -0.12, y: -0.02, z: 0 });
  });

  test("lifts a hoof only after carrying the weight off it, then folds it", (): void => {
    const plan: IEquineStanceRowsPlan = planEquineStanceRows(BODY, START, {
      ...PHASES,
      kind: "hoof",
      limb: "leftFore",
    });
    const loading: IEquineBodyPoseGoal = plan.goal(0.2);
    assert.equal(loading.limbs.leftFore.kind, "placed");
    const loaded: IEquineBodyPoseGoal = plan.goal(0.35);
    const lifted: IEquineBodyPoseGoal = plan.goal(1);
    near(lifted.trunk.translation, loaded.trunk.translation);
    // The weight leaves the left fore: away from it, behind and to the right.
    assert.ok(loaded.trunk.translation.x < 0 && loaded.trunk.translation.z > 0);
    const fore: EquineBodyPoseLimb = lifted.limbs.leftFore;
    if (fore.kind !== "folded") return assert.fail("the lifted fore folds");
    assert.deepEqual(fore.turns, [...EQUINE_STANCE_FOLDS.foreLift]);
    // It folds from where the loaded trunk carried its rest chain.
    const hoof: IAutoMovieVector3 | undefined = fore.chain.at(-1);
    if (hoof === undefined) return assert.fail("the chain ends at the hoof");
    near(hoof, {
      x: 0.625 + loaded.trunk.translation.x,
      y: 0,
      z: -0.25 + loaded.trunk.translation.z,
    });
    const halfway: EquineBodyPoseLimb = plan.goal(0.675).limbs.leftFore;
    if (halfway.kind !== "folded") return assert.fail("the lifting fore folds");
    assert.ok(Math.abs(halfway.turns[2] - 47.5) < 1e-9);
    assert.deepEqual(
      plan.events.map((event: IEquineStanceRowsEvent): string => event.label),
      ["leftForeOff", "leftForeOn"],
    );
  });

  test("folds a hind by the hind lift", (): void => {
    const hind: EquineBodyPoseLimb = planEquineStanceRows(BODY, START, {
      ...PHASES,
      kind: "hoof",
      limb: "rightHind",
    }).goal(1).limbs.rightHind;
    if (hind.kind !== "folded") return assert.fail("the lifted hind folds");
    assert.deepEqual(hind.turns, [...EQUINE_STANCE_FOLDS.hindLift]);
  });
});
