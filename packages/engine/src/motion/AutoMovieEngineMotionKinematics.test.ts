import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeleton,
  IAutoMovieSwivelNear,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineQuaternion,
} from "../index";

/** Joint axes on the parent's X, Y and Z. */
const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

/** A rest transform at a height on +Z. */
function rest(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * Whether two values hold the same numbers to the bit (`Object.is`, so -0 and
 * NaN count), with the same keys in every record and the same array lengths.
 */
function same(a: unknown, b: unknown): boolean {
  if (typeof a === "number" || typeof b === "number") return Object.is(a, b);
  if (
    typeof a !== "object" ||
    a === null ||
    typeof b !== "object" ||
    b === null
  )
    return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left: string[] = Object.keys(a);
  const right: string[] = Object.keys(b);
  return (
    left.length === right.length &&
    left.every(
      (key: string): boolean =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        same(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
}

describe("AutoMovieEngineMotionKinematics.prepareHingedChainAt", (): void => {
  /**
   * `prepareHingedChainAt` builds a hinged chain's setup once for one source and
   * places or reads it at any target: every placement and free reading equals the
   * same request prepared independently for each target to
   * the bit.
   *
   * Scenarios, on a three-bone arm (shoulder free within its box, elbow a hinge,
   * wrist turned toward a requested rotation) with nine target and swivel pairs:
   *
   * 1. Each prepared placement equals the one-shot placement in every number, signed
   *    zero included, and each prepared free reading the one-shot reading.
   * 2. A second prepared source read in the reverse order gives the same placements,
   *    so a placement does not depend on what was placed before it.
   */
  test("places every target as the one-shot request does", (): void => {
    const skeleton: IAutoMovieSkeleton = {
      id: "hinged-chain-at-prepared",
      bones: [
        {
          bone: "rightUpperArm",
          parent: null,
          rest: rest(0),
          constraint: {
            flexion: { min: -90, max: 170 },
            abduction: { min: -80, max: 80 },
            twist: { min: -90, max: 90 },
          },
        },
        {
          bone: "rightLowerArm",
          parent: "rightUpperArm",
          rest: rest(1),
          constraint: {
            flexion: { min: 0, max: 145 },
            abduction: null,
            twist: { min: -80, max: 80 },
          },
        },
        {
          bone: "rightHand",
          parent: "rightLowerArm",
          rest: rest(1),
          constraint: {
            flexion: { min: -70, max: 70 },
            abduction: { min: -30, max: 30 },
            twist: null,
          },
        },
      ],
    };
    const topology = AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
    const effectorRotation = AutoMovieEngineQuaternion.prepareAxisAngle(
      axes.abduction,
    )(25);
    function request(
      target: IAutoMovieVector3,
    ): IAutoMovieFitChainToTargetProps {
      return {
        skeleton,
        pose: { skeleton: skeleton.id, root: null, joints: [] },
        chain: {
          upper: "rightUpperArm",
          lower: "rightLowerArm",
          effector: "rightHand",
        },
        target,
        topology,
        jointAxes: {
          rightUpperArm: axes,
          rightLowerArm: { ...axes, twistPlacement: "distal" },
          rightHand: axes,
        },
        effectorRotation,
      };
    }
    const cases: [IAutoMovieVector3, number][] = [
      [{ x: 0.3, y: 0, z: 1.5 }, 0],
      [{ x: 0.3, y: 0, z: 1.5 }, 40],
      [{ x: -0.4, y: 0.2, z: 1.2 }, -75],
      [{ x: -0.4, y: 0.2, z: 1.2 }, 120],
      [{ x: 0.1, y: -0.5, z: 1.0 }, 15],
      [{ x: 0.6, y: 0.6, z: 0.4 }, -150],
      [{ x: 0, y: 0, z: 1.9 }, 90],
      [{ x: 0.2, y: 0.9, z: 0.8 }, 0],
      [{ x: 0, y: 0, z: 2.5 }, 30],
    ];

    // 1. Prepared against one-shot, in order.
    const placer: AutoMovieEngineMotionKinematics.IHingedChainPlacer =
      AutoMovieEngineMotionKinematics.prepareHingedChainAt(
        request({ x: 0, y: 0, z: 2 }),
      );
    const placed: unknown[] = [];
    for (const [target, swivel] of cases) {
      const props = request(target);
      const oneShot =
        AutoMovieEngineMotionKinematics.prepareHingedChainAt(props);
      const one: unknown = oneShot.place(props, swivel, 0);
      const prepared: unknown = placer.place(props, swivel, 0);
      placed.push(prepared);
      assert.ok(
        one !== null && same(one, prepared),
        `the prepared placement at swivel ${swivel} is the one-shot one`,
      );
      assert.ok(
        same(oneShot.free(props, swivel, 0), placer.free(props, swivel, 0)),
        `the prepared free reading at swivel ${swivel} is the one-shot one`,
      );
    }

    // 2. Another prepared source, read backwards.
    const again: AutoMovieEngineMotionKinematics.IHingedChainPlacer =
      AutoMovieEngineMotionKinematics.prepareHingedChainAt(
        request({ x: 0, y: 0, z: 2 }),
      );
    for (let k: number = cases.length - 1; k >= 0; --k) {
      const [target, swivel]: [IAutoMovieVector3, number] = cases[k]!;
      assert.ok(
        same(placed[k], again.place(request(target), swivel, 0)),
        `a reversed read at swivel ${swivel} places the same chain`,
      );
    }
  });
});

describe("AutoMovieEngineMotionKinematics.prepareSolveSeededChainFit", (): void => {
  /**
   * An obstruction sends a prescribed hinged arm to its continued orientation
   * fit. The arm starts straight on +Z, with a fixed shoulder and wrist. The
   * demand is Rz(a) Ry(b) and only the lower joint can turn about Z.
   *
   * Scenarios:
   *
   * 1. The prescribed zero twist survives obstruction. For the fixed wrist the
   *    residual at zero exceeds its minimum by at most a² / (4 sin(b / 2)), below
   *    the 1e-6 radian continuation band for a = 0.02 degrees and b = 0.277
   *    radians. The fallback emits its orientation.
   * 2. Omitting the seed's twist takes the demand's Z share, a, from the same
   *    blocked prescription. The clinical read allows 64 binary64 rounding units
   *    in radians for the quaternion products and conversions.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers continued orientation of a blocked prescribed arm with a zero prior and with an omitted prior.
   * @evidence contracts/development/testing.md#behavioral-verification Calls the prepared seeded chain fit with one blocked hinge setup and requests the two distinct continuation cases.
   * @evidence contracts/development/testing.md#independent-expectations The fixed wrist and axial lower joint make the residual excess at zero bounded by a squared divided by 4 sin(b/2), below the specified band. Without a prior, the analytic Z rotation supplies the full axial share.
   */
  test("keeps a blocked prescribed twist on its continued orientation", (): void => {
    const fixed: IAutoMovieJointConstraint = {
      flexion: null,
      abduction: null,
      twist: null,
    };
    const skeleton: IAutoMovieSkeleton = {
      id: "prescribed-twist-fallback",
      bones: [
        {
          bone: "rightUpperArm",
          parent: null,
          rest: rest(0),
          constraint: fixed,
        },
        {
          bone: "rightLowerArm",
          parent: "rightUpperArm",
          rest: rest(1),
          constraint: {
            flexion: { min: 0, max: 135 },
            abduction: null,
            twist: { min: -90, max: 90 },
          },
        },
        {
          bone: "rightHand",
          parent: "rightLowerArm",
          rest: rest(1),
          constraint: fixed,
        },
      ],
    };
    const degrees: number = 180 / Math.PI;
    const turn: number = 0.02;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(axes.twist)(turn),
      AutoMovieEngineQuaternion.prepareAxisAngle(axes.abduction)(
        0.277 * degrees,
      ),
    );
    const fit: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace =
      AutoMovieEngineMotionKinematics.prepareSeededChainFit({
        skeleton,
        pose: { skeleton: skeleton.id, root: null, joints: [] },
        chain: {
          upper: "rightUpperArm",
          lower: "rightLowerArm",
          effector: "rightHand",
        },
        topology: AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
        jointAxes: {
          rightUpperArm: axes,
          rightLowerArm: { ...axes, twistPlacement: "distal" },
          rightHand: axes,
        },
        effectorRotation: rotation,
        obstruction: (): number => 1,
      });
    const solve =
      AutoMovieEngineMotionKinematics.prepareSolveSeededChainFit(fit);
    const target: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
    const placed: IAutoMovieSwivelNear = {
      swivel: 0,
      branch: 0,
      tolerance: 0.01,
      prescribed: true,
    };
    function twist(
      result: IAutoMovieSeededChainFit,
    ): number | null | undefined {
      return result.pose.joints.find(
        (joint: IAutoMovieJointPose): boolean => joint.bone === "rightLowerArm",
      )?.twist;
    }

    let reads: number = 0;
    const continued: IAutoMovieSeededChainFit = solve(
      target,
      { ...placed, twist: 0 },
      undefined,
      (): void => {
        ++reads;
      },
    );
    assert.equal(
      reads,
      1,
      "the obstructed prescription reads its fallback once",
    );
    assert.equal(
      twist(continued),
      0,
      "the obstructed prescription still orients from the zero reference",
    );

    const cold: number | null | undefined = twist(solve(target, placed));
    const roundoff: number = 64 * Number.EPSILON * degrees;
    assert.ok(
      cold !== null && cold !== undefined && nclose(cold, turn, roundoff),
      "no reference takes the full axial share of the demand",
    );
  });
});

describe("AutoMovieEngineMotionKinematics.prepareFitSeededChainToTarget", (): void => {
  /**
   * A hinged limb reaching straight keeps a swivel seed. A limb of two 1 m
   * segments on +Z, its root free within wide limits and its mid joint a
   * hinge (an elbow, 0-145 degrees, or a knee, 0-150), is fitted to targets
   * at full reach, past it and just short of it, ahead, below and along its
   * rest line.
   *
   * Scenarios:
   *
   * 1. Each fit of the arm and of the leg carries the seed of its hinged
   *    candidate, also where the root's range clamps that candidate off the
   *    target and it is still the answer (sparring's `kick#1`, stage-slap's
   *    and kickboxing-round's `punch#1`/`jab#1` and parade's `rest#1` took no
   *    swivel, website runs 48042140128 and 48055044404).
   * 2. The end lies on a target within reach and range, at full reach on the
   *    line toward one past reach, and, for a target straight down past the
   *    root's 170 degrees, straight at full reach 10 degrees off it.
   */
  test("keeps a swivel seed for a straight arm and a straight leg", (): void => {
    const free: IAutoMovieJointConstraint = {
      flexion: { min: -170, max: 170 },
      abduction: { min: -170, max: 170 },
      twist: { min: -90, max: 90 },
    };
    for (const [upper, lower, effector, bend] of [
      ["rightUpperArm", "rightLowerArm", "rightHand", 145],
      ["rightUpperLeg", "rightLowerLeg", "rightFoot", 150],
    ] as const) {
      const skeleton: IAutoMovieSkeleton = {
        id: `straight-${upper}`,
        bones: [
          { bone: upper, parent: null, rest: rest(0), constraint: free },
          {
            bone: lower,
            parent: upper,
            rest: rest(1),
            constraint: {
              flexion: { min: 0, max: bend },
              abduction: null,
              twist: { min: -90, max: 90 },
            },
          },
          {
            bone: effector,
            parent: lower,
            rest: rest(1),
            constraint: { flexion: null, abduction: null, twist: null },
          },
        ],
      };
      const fit = AutoMovieEngineMotionKinematics.prepareFitSeededChainToTarget({
        skeleton,
        pose: { skeleton: skeleton.id, root: null, joints: [] },
        chain: { upper, lower, effector },
        topology: AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
        jointAxes: { [upper]: axes, [lower]: axes, [effector]: axes },
      });
      const end = AutoMovieEngineKinematics.prepareResolvePose(
        skeleton,
        { [upper]: axes, [lower]: axes, [effector]: axes },
        undefined,
        AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
        [effector],
      );
      // Where each fit must put the end: on a target within reach and range,
      // at full reach on the line toward one past reach.
      for (const [label, target, expected] of [
        ["at full reach ahead", { x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: 0 }],
        ["past reach ahead", { x: 0, y: 2.3, z: 0 }, { x: 0, y: 2, z: 0 }],
        ["just short ahead", { x: 0, y: 1.999, z: 0 }, { x: 0, y: 1.999, z: 0 }],
        ["along the rest", { x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: 2 }],
        ["past the root's range below", { x: 0, y: 0, z: -2 }, null],
      ] as const) {
        const result: IAutoMovieSeededChainFit = fit(target);
        assert.notEqual(
          result.seed,
          null,
          `${upper} ${label}: the fit keeps a seed`,
        );
        const at: IAutoMovieVector3 = end(result.pose).find(
          (bone) => bone.bone === effector,
        )!.worldPosition;
        if (expected !== null) {
          const miss: number = Math.hypot(
            at.x - expected.x,
            at.y - expected.y,
            at.z - expected.z,
          );
          assert.ok(
            nclose(miss, 0, 1e-6),
            `${upper} ${label}: the end lies ${miss} m from where it reaches`,
          );
          continue;
        }
        // Straight down is 180 degrees from the rest, past the root's 170:
        // the limb stays straight at full reach, 10 degrees off the target.
        const length: number = Math.hypot(at.x, at.y, at.z);
        const off: number =
          (Math.acos(Math.min(1, -at.z / length)) * 180) / Math.PI;
        assert.ok(
          nclose(length, 2, 1e-6) && nclose(off, 10, 1e-3),
          `${upper} ${label}: the end lies ${length} m out, ${off} degrees off`,
        );
      }
    }
  });
});
