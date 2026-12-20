import assert from "node:assert/strict";

import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

import { humanJointTable } from "./humanJointTable";
import { humanKinematics } from "./humanKinematics";

function segment(
  bone: AutoMovieHumanJointName,
  parent: AutoMovieHumanJointName | null,
  height: number,
): IAutoMovieHumanSharedSkeleton.IBone {
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: height, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  return { bone, parent, rest, length: Math.abs(height), anatomicalToRest: rest };
}

const skeleton: IAutoMovieHumanSharedSkeleton = {
  bones: [
    segment("hips", null, 1),
    segment("leftUpperLeg", "hips", 0),
    segment("leftLowerLeg", "leftUpperLeg", -0.4),
    segment("leftFoot", "leftLowerLeg", -0.4),
    segment("rightUpperLeg", "hips", 0),
    segment("rightLowerLeg", "rightUpperLeg", -0.4),
  ],
  helpers: [],
  centerlines: [],
};

test("sparse flexion moves only the selected side and reports clamps on hidden bones", (): void => {
  const table: IAutoMovieHumanJointTable = humanJointTable(skeleton);
  const result: ReturnType<typeof humanKinematics> = humanKinematics(skeleton, table, {
    pose: { legs: { left: { knee: { flexion: 90 } }, right: { knee: { flexion: 180 } } } },
    joints: ["leftFoot"],
  });
  assert.ok(result.success);
  assert.equal(result.value.posed.length, 1);
  assert.equal(result.value.posed[0]!.bone, "leftFoot");
  assert.ok(Math.abs(result.value.posed[0]!.position.x + 0.4) < Number.EPSILON);
  assert.deepEqual(result.value.clamped, [
    { path: "legs.right.knee.flexion", requested: 180, applied: 139.8 },
  ]);
});

test("conventional knee rotation and missing drive evidence stay unavailable", (): void => {
  const table: IAutoMovieHumanJointTable = humanJointTable(skeleton);
  const knee: IAutoMovieHumanJointTable.IJoint = table.joints[2]!;
  assert.equal(knee.axes.length, 1);
  assert.equal(knee.axes[0]!.positive, undefined);
  assert.equal(knee.axes[0]!.negative, undefined);
  const result: ReturnType<typeof humanKinematics> = humanKinematics(skeleton, table, {
    pose: { legs: { left: { knee: { rotation: 5 } } } },
  });
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.path, "$.pose.legs.left.knee.rotation");
});
