import assert from "node:assert/strict";

import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

import { humanDriveFindings } from "./humanDriveFindings";
import { humanJointTable } from "./humanJointTable";
import { humanKinematics } from "./humanKinematics";
import { humanLegEfforts } from "./humanLegEfforts";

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

test("Anderson peaks retain both directions and do not extrapolate across age gaps", (): void => {
  const base: IAutoMovieHumanJointTable = humanJointTable(skeleton);
  const male: IAutoMovieHumanJointTable = humanLegEfforts(base, "male", 1732, {
    type: "mass", ageYears: 25, massKg: 69,
  });
  const scale: number = 1.732 * 69 * 9.81;
  assert.equal(male.joints[1]!.axes[0]!.positive?.magnitude, scale * 0.113);
  assert.equal(male.joints[1]!.axes[0]!.negative?.magnitude, scale * 0.161);
  assert.equal(male.joints[1]!.axes[1]!.positive, undefined);
  assert.equal(male.joints[2]!.axes[0]!.positive?.magnitude, scale * 0.087);
  assert.equal(male.joints[5]!.axes[0]!.negative?.magnitude, scale * 0.163);
  assert.equal(male.joints[3]!.axes[0]!.positive?.magnitude, scale * 0.033);
  assert.equal(male.joints[3]!.axes[0]!.negative?.magnitude, scale * 0.095);
  for (const ageYears of [17, 26, 54, Number.NaN])
    assert.equal(humanLegEfforts(base, "male", 1732, { type: "mass", ageYears, massKg: 69 }), base);
  assert.equal(humanLegEfforts(base, "male", 1732, undefined), base);
  assert.equal(humanLegEfforts(base, "male", 1732, {
    type: "mass", ageYears: 25, massKg: 69,
  }, 70), base);
  assert.equal(humanLegEfforts(base, "male", 1732, {
    type: "bmi", ageYears: 25, bmi: 22,
  }, 69), base);
  assert.equal(humanLegEfforts(base, "male", 3000, {
    type: "mass", ageYears: 25, massKg: 69,
  }), base);
  const female: IAutoMovieHumanJointTable = humanLegEfforts(base, "female", 1600, {
    type: "bmi", ageYears: 65, bmi: 22,
  });
  assert.equal(female.joints[2]!.axes[0]!.positive?.magnitude, 1.6 * (22 * 1.6 * 1.6) * 9.81 * 0.060);
  assert.equal(base.joints[2]!.axes[0]!.positive, undefined);
});

test("a single measured direction does not power its opposite", (): void => {
  const knee: IAutoMovieHumanJointTable.IJoint = humanJointTable(skeleton).joints[2]!;
  const positive: IAutoMovieHumanJointTable.ILimit = {
    magnitude: 12, unit: "N m", protocol: "synthetic", source: "test",
  };
  const axis: IAutoMovieHumanJointTable.IAxis = { ...knee.axes[0]!, positive };
  const findings: ReturnType<typeof humanDriveFindings> = humanDriveFindings({
    joints: [{ ...knee, axes: [axis] }],
  });
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.kind, "service");
  assert.deepEqual(findings[0]!.segments, ["jointTable", "leftLowerLeg", "flexion", "negative"]);
  assert.deepEqual(humanDriveFindings({
    joints: [{ ...knee, axes: [{ ...axis, negative: { ...positive, protocol: "reverse test" } }] }],
  }), []);
});

test("a selected joint must belong to the measured skeleton", (): void => {
  const table: IAutoMovieHumanJointTable = humanJointTable(skeleton);
  const result: ReturnType<typeof humanKinematics> = humanKinematics(skeleton, table, {
    pose: {}, joints: ["hips", "rightFoot"],
  });
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.path, "$.joints.1");
});

test("clinical shoulder flexion raises the hanging arm forward on both sides", (): void => {
  const bones: IAutoMovieHumanSharedSkeleton.IBone[] = [];
  for (const side of ["left", "right"] as const) {
    bones.push(segment(`${side}UpperArm`, null, 1));
    const elbow: IAutoMovieHumanSharedSkeleton.IBone = segment(`${side}LowerArm`, `${side}UpperArm`, 0);
    bones.push({ ...elbow, length: 0.3, rest: {
      ...elbow.rest, translation: { x: side === "left" ? 0.3 : -0.3, y: 0, z: 0 },
    } });
    bones.push(segment(`${side}ThumbProximal`, `${side}LowerArm`, 0));
  }
  const arms: IAutoMovieHumanSharedSkeleton = { bones, helpers: [], centerlines: [] };
  const result: ReturnType<typeof humanKinematics> = humanKinematics(arms, humanJointTable(arms), {
    pose: { arms: {
      left: { shoulder: { flexion: 90 }, hand: { thumb: { mcpFlexion: 51 } } },
      right: { shoulder: { flexion: 90 } },
    } },
    joints: ["leftLowerArm", "rightLowerArm"],
  });
  assert.ok(result.success);
  assert.equal(result.value.posed.length, 2);
  for (const placement of result.value.posed) {
    assert.ok(Math.abs(placement.position.x - 0.3) < Number.EPSILON);
    assert.ok(Math.abs(placement.position.y - 1) < Number.EPSILON);
  }
  assert.deepEqual(result.value.clamped, [
    { path: "arms.left.hand.thumb.mcpFlexion", requested: 51, applied: 50 },
  ]);
});
