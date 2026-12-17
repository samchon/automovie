import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "../../index";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_BODY_FIT_TOLERANCE } from "./HUMAN_BODY_FIT_TOLERANCE";
import { prepareHumanBodyFitFit } from "./prepareHumanBodyFitFit";

/** The left arm's clinical angles: the only variables the fit moves. */
const ARM: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
  { kind: "angle", bone: "leftUpperArm", axis: 0 },
  { kind: "angle", bone: "leftUpperArm", axis: 1 },
  { kind: "angle", bone: "leftUpperArm", axis: 2 },
  { kind: "angle", bone: "leftLowerArm", axis: 0 },
];

describe("prepareHumanBodyFitFit", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The arms held 25 degrees out, clear of the trunk's colliders: at rest the
  // fixture's arm lies within the fit's clearance of the trunk.
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [0, 25, 0], rightUpperArm: [0, 25, 0] },
    limbs: {},
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const readFit = prepareHumanBodyFitFit({ body, variables: ARM });
  const bones = (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    body.poseResolution.resolveMap(display(posture));
  const rest: IAutoMovieResolvedBones = bones(standing);
  const wrist: IAutoMovieVector3 = rest[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const fit = (goal?: IAutoMovieVector3): IAutoMovieMotionHumanBodyFitTypes.IResult =>
    readFit({ posture: standing, targets: goal === undefined ? [] : [{ bone: "leftHand", goal }] });

  test("a common support translation only reads the start and its correction", (): void => {
    let reads: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        resolveMap: (pose: IAutoMoviePose): IAutoMovieResolvedBones => {
          ++reads;
          return body.poseResolution.resolveMap(pose);
        },
      },
    };
    const translate: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
      { body: counted, variables: [{ kind: "place", axis: "x" }] },
      undefined,
      "support",
    );
    for (const offset of [1 / 8, -1 / 8]) {
      const before: number = reads;
      const result: IAutoMovieMotionHumanBodyFitTypes.IResult = translate({
        posture: standing,
        targets: (["leftHand", "rightHand"] as const).map((bone: "leftHand" | "rightHand"): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
          const at: IAutoMovieVector3 = rest[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
          return { bone, goal: { ...at, x: at.x + offset } };
        }),
      });
      assert.ok(result.feasible);
      assert.ok(nclose(result.posture.root.x, offset, HUMAN_BODY_FIT_TOLERANCE));
      // A common horizontal displacement is one rigid degree of freedom.
      assert.ok(reads - before <= 2, `read the full body ${reads - before} times`);
    }
  });

  test("a translated set of handles preserves free arm angles", (): void => {
    const translate: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
      { body, variables: [{ kind: "place", axis: "x" }, { kind: "place", axis: "z" }, ...ARM] },
      undefined,
      "support",
    );
    const result: IAutoMovieMotionHumanBodyFitTypes.IResult = translate({
      posture: standing,
      targets: (["leftHand", "rightHand"] as const).map(
        (bone: "leftHand" | "rightHand"): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
          const at: IAutoMovieVector3 = rest[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
          return { bone, goal: { ...at, x: at.x + 0.125, z: at.z - 0.0625 } };
        },
      ),
    });
    assert.ok(result.feasible);
    assert.ok(Math.abs(result.posture.root.x - 0.125) < 1e-12);
    assert.ok(Math.abs(result.posture.root.z + 0.0625) < 1e-12);
    assert.deepEqual(result.posture.joints.leftUpperArm, standing.joints.leftUpperArm);
  });

  test("keeps the preferred posture, feasible, with no target", () => {
    const still: IAutoMovieMotionHumanBodyFitTypes.IResult = fit();
    assert.ok(still.feasible);
    assert.ok(vclose(bones(still.posture)[AutoMovieCoreBoneIndex.leftHand]!.worldPosition, wrist, 1e-9));
  });

  test("lands the wrist on a reachable goal within the fit's tolerance, the other arm, no variable, still", () => {
    const goal: IAutoMovieVector3 = { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 };
    const reached: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(goal);
    const shown: IAutoMovieResolvedBones = bones(reached.posture);
    assert.ok(reached.feasible && reached.converged);
    // Residuals are in millimetres.
    assert.ok(reached.residuals[0]!.point <= 0.5);
    assert.ok(AutoMovieCoreVector3.distance(shown[AutoMovieCoreBoneIndex.leftHand]!.worldPosition, goal) <= 0.0005);
    assert.ok(
      vclose(
        shown[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
        rest[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
        1e-9,
      ),
    );
  });

  test("reports a goal two metres away, past the arm's reach, infeasible with over a metre of residual", () => {
    const far: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({ x: wrist.x + 2, y: wrist.y, z: wrist.z });
    assert.ok(!far.feasible);
    assert.ok(far.residuals[0]!.point > 1000);
  });
});

describe("prepareHumanBodyFitFit balance forms", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [0, 25, 0], rightUpperArm: [0, 25, 0] },
    limbs: {},
  };
  const left: RegExp = /^left(Foot|Toes)$/;
  const right: RegExp = /^right(Foot|Toes)$/;
  const fit = prepareHumanBodyFitFit({
    body,
    variables: [{ kind: "angle", bone: "leftUpperArm", axis: 0 }],
    self: false,
  });

  test("reads a saved untagged named support as the tagged one", () => {
    const untagged: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
      posture,
      bearing: [left, right],
      balance: { parts: [left] },
    });
    const tagged: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
      posture,
      bearing: [left, right],
      balance: { type: "parts", parts: [left] },
    });
    assert.equal(untagged.balance, tagged.balance);
    assert.equal(untagged.feasible, tagged.feasible);
    assert.equal(untagged.reason, tagged.reason);
  });
});

describe("prepareHumanBodyFitFit priced and framed targets", async () => {
  const RADIUS: number = 1 / 8;
  const ROUNDOFF: number = 1e-12;
  // sco's constraint tolerance, metres: trajopt's 1e-4 m (0.1 mm in the fit's millimetre rows).
  const REQUIRED_CONTACT_PRECISION: number = 1e-4;
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const SPHERE: IAutoMoviePhysicalShape = {
    id: "sphere",
    material: "solid",
    kind: "sphere",
    radius: RADIUS,
    transform: { position: ZERO, rotation: IDENTITY },
  };
  const fixture: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The hips' only collider is the sphere.
  const body: IAutoMovieMotionHumanBody = {
    ...fixture,
    colliders: { bones: ["hips"], segments: [{ bone: "hips", offset: ZERO, rotation: IDENTITY, shapes: [SPHERE] }] },
  };
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftUpperArm: [0, 25, 0], rightUpperArm: [0, 25, 0] },
    limbs: {},
  };
  const hipOf = (b: IAutoMovieMotionHumanBody, p: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    preparePoseBones(b)(prepareResolveHumanPosture(b)(p).pose)[AutoMovieCoreBoneIndex.hips]!.worldPosition;
  const hip: IAutoMovieVector3 = hipOf(body, posture);
  const carrier: IAutoMovieRigidTransform = {
    position: hip,
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  };

  test("increases an explicit soft price until a reachable translation holds", (): void => {
    // At 0.25 m the pull's slope is 10,000 x 0.25 / 1,000 = 2.5 per mm.
    // A price of 0.1 alone stops at 0.01 m. The penalty loop can exceed
    // 2.5 without changing the relative price of the goal.
    const goal: IAutoMovieVector3 = { ...hip, x: hip.x + 0.25 };
    const fit: IAutoMovieMotionHumanBodyFitTypes.IResult = prepareHumanBodyFitFit({
      body,
      variables: [{ kind: "place", axis: "x" }],
    })({ posture, targets: [{ bone: "hips", goal, price: 0.1 }] });
    assert.ok(fit.feasible && fit.converged);
    assert.ok(nclose(hipOf(body, fit.posture).x, goal.x, HUMAN_BODY_FIT_TOLERANCE));
  });

  test("holds a point on a turned frame's material Y and Z within the real material X bound", () => {
    const placed: IAutoMovieMotionHumanBodyFitTypes.IResult = prepareHumanBodyFitFit({
      body,
      variables: [
        { kind: "place", axis: "x" },
        { kind: "place", axis: "z" },
      ],
    })({
      posture: { ...posture, root: { ...posture.root, z: 1 / 8 } },
      start: posture,
      targets: [
        { bone: "hips", frame: carrier, axes: ["y", "z"], goal: { x: 0, y: 0, z: 1 / 16 } },
        { bone: "hips", frame: carrier, axes: ["x"], goal: { x: -1 / 8, y: 0, z: 0 }, bound: 1 / 16 },
      ],
    });
    const shown: IAutoMovieVector3 = hipOf(body, placed.posture);
    assert.ok(placed.feasible);
    assert.equal(placed.exterior, undefined);
    // A quarter turn about +Y maps material Z to world X and material X to world -Z.
    assert.ok(nclose(shown.x - hip.x, 1 / 16, HUMAN_BODY_FIT_TOLERANCE));
    assert.ok(nclose(shown.y, hip.y, ROUNDOFF));
    assert.ok(nclose(shown.z - hip.z, 1 / 8, HUMAN_BODY_FIT_TOLERANCE));
  });

  test("corrects a required contact's seed miss inside the old soft band, or refuses it when locked", () => {
    // A 0.244 mm seed miss fits inside the first 1 mm trust step and the old 0.25 mm band.
    const near: IAutoMovieMotionHumanPosture = { ...posture, root: { ...posture.root, x: 1 / 16 - 1 / 4096 } };
    const corrected: IAutoMovieMotionHumanBodyFitTypes.IResult = prepareHumanBodyFitFit({
      body,
      variables: [{ kind: "place", axis: "x" }],
    })({ posture: near, targets: [{ bone: "hips", frame: carrier, axes: ["z"], goal: { x: 0, y: 0, z: 1 / 16 }, required: true }] });
    assert.ok(corrected.feasible);
    assert.ok(nclose(corrected.posture.root.x, 1 / 16, REQUIRED_CONTACT_PRECISION));
    const locked: IAutoMovieMotionHumanBodyFitTypes.IResult = prepareHumanBodyFitFit({
      body,
      variables: [{ kind: "place", axis: "z" }],
    })({ posture: near, targets: [{ bone: "hips", axes: ["x"], goal: { ...hip, x: hip.x + 1 / 16 }, required: true }] });
    assert.ok(!locked.feasible);
    assert.equal(locked.reason, "failed");
    assert.ok(nclose(locked.posture.root.x, near.root.x, ROUNDOFF));
  });
});
