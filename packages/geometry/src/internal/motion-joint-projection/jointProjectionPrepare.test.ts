import { prepareClampJointRomValues } from "../joint-rom/prepareClampJointRomValues";
import { declareOwnedClamp } from "../joint-rom/declareOwnedClamp";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import { jointProjectionPrepare } from "./jointProjectionPrepare";

const prepareAdmitPreparedJointInto = AutoMovieGeometryKinematicsOperations.prepareAdmitPreparedJointInto;
const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;

describe("jointProjectionPrepare", (): void => {
  type Projector = ReturnType<typeof jointProjectionPrepare>;
  type Projection = ReturnType<Projector["withQuaternion"]>;

  function sameComponent(actual: number | null, expected: number | null): void {
    if (actual === null || expected === null) {
      assert.equal(actual, expected);
      return;
    }
    assert.ok(nclose(actual, expected, 0), `${actual} differs from ${expected}`);
    // A zero absolute difference alone cannot distinguish +0 and -0.
    if (expected === 0) assert.ok(Object.is(actual, expected));
  }

  function sameJoint(actual: IAutoMovieJointPose, expected: IAutoMovieJointPose): void {
    assert.equal(actual.bone, expected.bone);
    sameComponent(actual.flexion, expected.flexion);
    sameComponent(actual.abduction, expected.abduction);
    sameComponent(actual.twist, expected.twist);
  }

  function sameProjection(actual: Projection, expected: Projection): void {
    sameJoint(actual.joint, expected.joint);
    sameComponent(actual.quaternion.x, expected.quaternion.x);
    sameComponent(actual.quaternion.y, expected.quaternion.y);
    sameComponent(actual.quaternion.z, expected.quaternion.z);
    sameComponent(actual.quaternion.w, expected.quaternion.w);
  }

  const constraint: IAutoMovieJointConstraint = {
    flexion: { min: -40, max: 60 },
    abduction: { min: -25, max: 30 },
    abductionFlexed: { flexion: 60, max: 45 },
    twist: null,
  };
  const frame: IAutoMovieRestFrame = {
    flexion: { sign: -1, neutral: 10 },
    abduction: { sign: 1, neutral: -5 },
  };
  const clampValues: ReturnType<typeof prepareClampJointRomValues> =
    prepareClampJointRomValues("rightHand", constraint);
  const nativeClamp: AutoMovieGeometryMotionJointProjection.IProps["clamp"] = declareOwnedClamp(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      clampValues(joint.flexion, joint.abduction, joint.twist, joint),
    constraint,
  );
  function foreignClamp(joint: IAutoMovieJointPose): IAutoMovieJointPose {
    return nativeClamp(joint);
  }
  const composeInto: ReturnType<typeof prepareAdmitPreparedJointInto> =
    prepareAdmitPreparedJointInto({
      axes: DEFAULT_JOINT_AXES,
      basis: DEFAULT_JOINT_AXES,
      frame,
    });
  const scratch: Float64Array = new Float64Array(4);
  function composeAngles(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieQuaternion {
    composeInto(scratch, 0, flexion, abduction, twist);
    return { x: scratch[0]!, y: scratch[1]!, z: scratch[2]!, w: scratch[3]! };
  }

  function boxProps(): AutoMovieGeometryMotionJointProjection.IProps {
    const box: IAutoMovieJointConstraint = {
      flexion: { min: -40, max: 60 },
      abduction: { min: -25, max: 30 },
      twist: null,
    };
    const values: ReturnType<typeof prepareClampJointRomValues> =
      prepareClampJointRomValues("rightHand", box);
    const clamp: AutoMovieGeometryMotionJointProjection.IProps["clamp"] = declareOwnedClamp(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
        values(joint.flexion, joint.abduction, joint.twist, joint),
      box,
    );
    return {
      domain: { bone: "rightHand", constraint: box },
      basis: DEFAULT_JOINT_AXES,
      frame,
      clamp,
    };
  }

  test("single-axis turns stop at the four clinical bounds in the signed rest frame", (): void => {
    const project: Projector = jointProjectionPrepare(boxProps());
    // Flexion is 10 - X and abduction is Z - 5, in degrees. With the
    // other axes at rest, nearest rotation clips only the driven angle.
    // For pure Y twist, the dot with Z then X is a diagonal bilinear
    // form with coefficients cos(20°) and ±sin(20°). The larger magnitude
    // is the cosine, so the closest allowed orientation is identity.
    for (const [axis, asked, shown, flexion, abduction] of [
      ["x", 70, 50, -40, -5],
      ["x", -70, -50, 60, -5],
      ["z", 70, 35, 10, 30],
      ["z", -70, -20, 10, -25],
      ["y", 40, 0, 10, -5],
      ["y", -40, 0, 10, -5],
    ] as const) {
      const half: number = asked * Math.PI / 360;
      const target: IAutoMovieQuaternion = {
        x: axis === "x" ? Math.sin(half) : 0,
        y: axis === "y" ? Math.sin(half) : 0,
        z: axis === "z" ? Math.sin(half) : 0,
        w: Math.cos(half),
      };
      const pair: Projection = project.withQuaternion(target);
      sameJoint(project(target), pair.joint);
      assert.equal(pair.joint.bone, "rightHand");
      assert.ok(pair.joint.flexion !== null && nclose(pair.joint.flexion, flexion, 1e-12));
      assert.ok(pair.joint.abduction !== null && nclose(pair.joint.abduction, abduction, 1e-12));
      assert.ok(pair.joint.twist !== null && nclose(pair.joint.twist, 0, 0));
      const angle: number = shown * Math.PI / 360;
      assert.ok(nclose(pair.quaternion.x, axis === "x" ? Math.sin(angle) : 0, 1e-12));
      assert.ok(nclose(pair.quaternion.y, 0, 1e-12));
      assert.ok(nclose(pair.quaternion.z, axis === "z" ? Math.sin(angle) : 0, 1e-12));
      assert.ok(nclose(pair.quaternion.w, Math.cos(angle), 1e-12));
    }
  });

  test("stationary angle screens preserve edges, corners and near-boundary ties", (): void => {
    const props: AutoMovieGeometryMotionJointProjection.IProps = boxProps();
    const { clamp }: AutoMovieGeometryMotionJointProjection.IProps = props;
    const fast: Projector = jointProjectionPrepare(props);
    // The forwarding clamp has no ownership declaration, so it must score
    // the general bilinear candidates without the native phase screens.
    const full: typeof fast = jointProjectionPrepare({
      ...props, clamp: (joint: IAutoMovieJointPose): IAutoMovieJointPose => clamp(joint),
    });
    for (const [flexion, abduction, twist] of [
      [-90, -65, 20], [-90, 65, 20], [90, -65, -20], [90, 65, -20],
      [-90, -5, 0], [90, -5, 0], [10, -65, 0], [10, 65, 0],
      [60 - 1e-12, 45, 0], [60 + 1e-12, 45, 0], [-70, -25 + 1e-12, 0],
      [-70, -25 - 1e-12, 0], [10, -5, 35], [10, -5, 90],
    ] as const) {
      const q: IAutoMovieQuaternion = composeAngles(flexion, abduction, twist);
      for (const target of [q, { x: -q.x, y: -q.y, z: -q.z, w: -q.w }]) {
        const expected: Projection = full.withQuaternion(target);
        sameJoint(fast(target), expected.joint);
        sameProjection(fast.withQuaternion(target), expected);
      }
    }
  });

  test("native plain-box interior and boundary fast paths match foreign path bit-for-bit", (): void => {
    const fast: Projector = jointProjectionPrepare({
      domain: { bone: "rightHand", constraint },
      basis: DEFAULT_JOINT_AXES,
      frame,
      clamp: nativeClamp,
    });
    const reference: Projector = jointProjectionPrepare({
      domain: { bone: "rightHand", constraint },
      basis: DEFAULT_JOINT_AXES,
      frame,
      clamp: foreignClamp,
    });

    const targets: readonly IAutoMovieQuaternion[] = [
      // Interior target (exercises keeps fast path)
      composeAngles(15, -10, 0),
      // Boundary target (exercises fillMatrix + scoreScalar + trig cache)
      composeAngles(110, 70, 25),
      // Opposite boundary target (exercises cache reuse + abductionFlexed)
      composeAngles(-95, -60, -20),
      // Signed-zero target
      { x: -0, y: -0, z: -0, w: 1 },
      // Unnormalized target
      { x: 0.6, y: -0.8, z: 0.4, w: 1.2 },
    ];

    for (const target of targets) {
      const a: Projection = reference.withQuaternion(target);
      const b: Projection = fast.withQuaternion(target);
      sameProjection(b, a);
      sameJoint(fast(target), a.joint);
      // Mutate returned objects to confirm zero state leakage across calls.
      b.joint.flexion = 999;
      b.quaternion.x = 888;
    }
  });

  test("dynamic getter switching native to foreign mid-query keeps exact receiver and isolation", (): void => {
    interface IRetained {
      input: IAutoMovieJointPose;
      flexion: number | null;
    }
    let firstRead: boolean = true;
    const retained: IRetained[] = [];
    const wrapped: AutoMovieGeometryMotionJointProjection.IProps["clamp"] = function (
      this: unknown,
      joint: IAutoMovieJointPose,
    ): IAutoMovieJointPose {
      assert.equal(this, props);
      retained.push({ input: joint, flexion: joint.flexion });
      return nativeClamp(joint);
    };
    const props: AutoMovieGeometryMotionJointProjection.IProps = {
      domain: { bone: "rightHand", constraint },
      basis: DEFAULT_JOINT_AXES,
      frame,
      get clamp(): AutoMovieGeometryMotionJointProjection.IProps["clamp"] {
        if (firstRead) {
          firstRead = false;
          return nativeClamp;
        }
        return wrapped;
      },
    };
    const projector: Projector = jointProjectionPrepare(props);
    const out: Projection = projector.withQuaternion(composeAngles(110, 70, 25));
    assert.ok(retained.length > 0);
    for (const entry of retained) {
      sameComponent(entry.input.flexion, entry.flexion);
    }
    assert.ok(out.joint.flexion !== null && out.joint.flexion <= 60);
  });
});
