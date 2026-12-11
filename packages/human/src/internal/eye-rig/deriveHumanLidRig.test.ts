import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieEngineKinematics, AutoMovieEngineSkinning } from "@automovie/engine";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinHelperBone,
  IAutoMovieBone,
  IAutoMovieExpressionJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { HUMAN_LID_LAW } from "./HUMAN_LID_LAW";
import type { IHumanLidRig } from "./IHumanLidRig";
import { blendHumanSkinMotions } from "./blendHumanSkinMotions";
import { deriveHumanLidRig } from "./deriveHumanLidRig";

/** A synthetic globe radius, metres. */
const RADIUS: number = 0.012;

/** The synthetic fissure's margins, degrees above the gaze axis. */
const UPPER: number = 12;
const LOWER: number = -25;

/**
 * Two spherical globes on the tube skeleton's eyes and a lid sheet over each
 * at 0.2 mm, open between the margins, each lid's share falling from 0.9 at
 * its margin to none 45 to 58 degrees away.
 */
function syntheticLids(): {
  rig: IHumanDerivedSkinRig;
  restBones: readonly IAutoMovieResolvedBone[];
  lids: IHumanLidRig;
  input: Parameters<typeof deriveHumanLidRig>[0];
  positions: number[];
} {
  const frames = createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
    "lids",
  );
  const restBones = AutoMovieEngineKinematics.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  )({ skeleton: "lids", root: null, joints: [] });
  const globe: number[] = [];
  for (let i: number = 0; i <= 36; ++i)
    for (let j: number = 0; j < 36; ++j) {
      const a: number = (i * Math.PI) / 36;
      const b: number = (j * 2 * Math.PI) / 36;
      globe.push(
        RADIUS * Math.cos(a),
        RADIUS * Math.sin(a) * Math.cos(b),
        RADIUS * Math.sin(a) * Math.sin(b),
      );
    }
  const positions: number[] = [];
  const upper: number[] = [];
  const lower: number[] = [];
  const eyes = (["leftEye", "rightEye"] as const).map((bone) => {
    const centre = rig.jointPositions.get(bone)!;
    for (let phi: number = -70; phi <= 70; phi += 1)
      for (let theta: number = -30; theta <= 30; theta += 2) {
        if (phi > LOWER && phi < UPPER) continue;
        const p: number = (phi * Math.PI) / 180;
        const t: number = (theta * Math.PI) / 180;
        const r: number = RADIUS + 0.0002;
        positions.push(
          centre[0] + r * Math.cos(p) * Math.cos(t),
          centre[1] + r * Math.sin(p),
          centre[2] + r * Math.cos(p) * Math.sin(t),
        );
        upper.push(phi >= UPPER ? 0.9 * (1 - (phi - UPPER) / 58) : 0);
        lower.push(phi <= LOWER ? 0.9 * (1 - (LOWER - phi) / 45) : 0);
      }
    return {
      bone,
      rest: rig.skeleton.bones.find((b: IAutoMovieBone): boolean => b.bone === bone)!.rest,
      centre,
      globe,
    };
  });
  const input: Parameters<typeof deriveHumanLidRig>[0] = {
    positions,
    upper: Float64Array.from(upper),
    lower: Float64Array.from(lower),
    eyes,
    head: restBones.find((b: IAutoMovieResolvedBone): boolean => b.bone === "head")!
      .worldRotation,
  };
  const lids: IHumanLidRig | null = deriveHumanLidRig(input);
  assert.ok(lids !== null, "the synthetic lids rest on their globes");
  return { rig, restBones, lids, input, positions };
}

describe("deriveHumanLidRig", (): void => {
  test("a missing lid binding leaves the skin without a lid rig", (): void => {
    const { input } = syntheticLids();
    const unbound: Float64Array = new Float64Array(input.upper.length);
    for (const shares of [
      { upper: unbound },
      { lower: unbound },
      { upper: unbound, lower: unbound },
    ])
      assert.equal(deriveHumanLidRig({ ...input, ...shares }), null);
  });

  test("a full blink and squint slide the lid origins by the measured millimetres on a reference-size globe", (): void => {
    const { rig, restBones, lids } = syntheticLids();
    const skeleton: IAutoMovieSkeleton = {
      ...rig.skeleton,
      helpers: [...(rig.skeleton.helpers ?? []), ...lids.helpers],
    };
    const add: ReturnType<typeof AutoMovieEngineKinematics.prepareAddJointMotions> =
      AutoMovieEngineKinematics.prepareAddJointMotions(skeleton, lids.expressionJoints);
    const locals: ReturnType<typeof AutoMovieEngineSkinning.prepareHelperLocals> =
      AutoMovieEngineSkinning.prepareHelperLocals(lids.helpers);
    const head: IAutoMovieResolvedBone = restBones.find(
      (b: IAutoMovieResolvedBone): boolean => b.bone === "head",
    )!;
    for (const side of lids.sides) {
      const left: boolean = side.eye === "leftEye";
      for (const [channel, bone, row] of [
        ["eyeBlink", side.upper, HUMAN_LID_LAW.channels.blink.upper],
        ["eyeSquint", side.lower, HUMAN_LID_LAW.channels.squint.lower],
      ] as const) {
        const name: string = channel + (left ? "Left" : "Right");
        const pose: IAutoMoviePose = add(
          { skeleton: skeleton.id, root: null, joints: [] },
          lids.expressionJoints.map(
            (binding: IAutoMovieExpressionJoint): number => Number(binding.channel === name),
          ),
        );
        const index: number = lids.helpers.findIndex(
          (helper: IAutoMovieHelperBone): boolean => helper.bone === bone,
        );
        const p: IAutoMovieVector3 = world(head, locals(pose)[index]!).position;
        // A 24 mm globe needs no rescaling. Allow 1 nm of transform roundoff.
        const slide: IAutoMovieVector3 = row.slide!;
        const dx: number = 1000 * (p.x - side.centre[0]);
        const dy: number = 1000 * (p.y - side.centre[1]);
        const dz: number = 1000 * (p.z - side.centre[2]);
        assert.ok(nclose(dx, slide.x, 1e-6), `${name} moves ${dx} mm forward, expected ${slide.x}`);
        assert.ok(nclose(dy, slide.y, 1e-6));
        assert.ok(nclose(dz, left ? slide.z : -slide.z, 1e-6));
      }
    }
  });

  test("each lid helper turns about its globe centre, keeping every point's distance to it", (): void => {
    const { restBones, lids, positions } = syntheticLids();
    const head: IAutoMovieResolvedBone = restBones.find(
      (b: IAutoMovieResolvedBone): boolean => b.bone === "head",
    )!;
    const locals: ReturnType<typeof AutoMovieEngineSkinning.prepareHelperLocals> =
      AutoMovieEngineSkinning.prepareHelperLocals(lids.helpers);
    const angles: readonly number[] = [-30, -7, 0, 11, 25];
    for (const side of lids.sides)
      for (const bone of [side.upper, side.lower]) {
        const index: number = lids.helpers.findIndex((h) => h.bone === bone);
        const rest = world(head, locals({})[index]!);
        for (const flexion of angles)
          for (const abduction of angles)
            for (const twist of angles) {
              const pose: IAutoMovieHelperPose = { bone, flexion, abduction, twist };
              const posed = world(head, locals({ helpers: [pose] })[index]!);
              const turn: IAutoMovieQuaternion = multiply(posed.rotation, conjugate(rest.rotation));
              for (const v of side.vertices.filter((_, n: number): boolean => n % 97 === 0)) {
                const p: IAutoMovieVector3 = {
                  x: positions[3 * v]! - rest.position.x,
                  y: positions[3 * v + 1]! - rest.position.y,
                  z: positions[3 * v + 2]! - rest.position.z,
                };
                const q: IAutoMovieVector3 = rotate(turn, p);
                const moved: IAutoMovieVector3 = {
                  x: posed.position.x + q.x - side.centre[0],
                  y: posed.position.y + q.y - side.centre[1],
                  z: posed.position.z + q.z - side.centre[2],
                };
                const before: number = Math.hypot(
                  positions[3 * v]! - side.centre[0],
                  positions[3 * v + 1]! - side.centre[1],
                  positions[3 * v + 2]! - side.centre[2],
                );
                assert.ok(
                  Math.abs(Math.hypot(moved.x, moved.y, moved.z) - before) < 1e-12,
                  `${bone} at ${flexion}/${abduction}/${twist} moves vertex ${v} off its sphere`,
                );
              }
            }
      }
  });

  test("the contact is the fissure over the pupil and the margins over it take whole shares", (): void => {
    const { lids, positions } = syntheticLids();
    for (const side of lids.sides) {
      assert.ok(
        Math.abs(side.contact - (UPPER - LOWER)) < 0.1,
        `${side.eye} contact ${side.contact}, fissure ${UPPER - LOWER}`,
      );
      for (const v of side.vertices) {
        const dz: number = positions[3 * v + 2]! - side.centre[2];
        const dy: number = positions[3 * v + 1]! - side.centre[1];
        const dx: number = positions[3 * v]! - side.centre[0];
        if (Math.abs(dz) > 1e-9) continue;
        const phi: number = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
        if (phi === UPPER) assert.ok(Math.abs(lids.upper[v]! - 1) < 1e-2, `upper margin ${lids.upper[v]}`);
        if (phi === LOWER) assert.ok(Math.abs(lids.lower[v]! - 1) < 1e-2, `lower margin ${lids.lower[v]}`);
      }
    }
  });

  test("both lids follow the measured upward, downward, inward and outward shares", (): void => {
    const { rig, lids } = syntheticLids();
    const follow: ReturnType<typeof AutoMovieEngineKinematics.prepareResolveHelperFollow> =
      AutoMovieEngineKinematics.prepareResolveHelperFollow(
        { ...rig.skeleton, helpers: lids.helpers },
        rig.jointAxes,
        rig.restFrames,
      );
    for (const side of lids.sides) {
      const mirror: number = side.eye === "leftEye" ? 1 : -1;
      // A ten-degree turn stays clear of the stops and isolates each sign
      // of the source axes. Horizontal turns mirror across the face.
      for (const [flexion, twist, upper, lower] of [
        [10, 0, 9.77, 5.78],
        [-10, 0, -7.31, -3.29],
        [0, 10, -0.18, 0.34],
        [0, -10, -0.5, 0.03],
      ] as const) {
        const pose: IAutoMoviePose = follow({
          skeleton: rig.skeleton.id,
          root: null,
          joints: [{ bone: side.eye, flexion, abduction: null, twist: mirror * twist }],
        });
        for (const [bone, expected] of [[side.upper, upper], [side.lower, lower]] as const) {
          const helper: IAutoMovieHelperPose | undefined = pose.helpers?.find(
            (h: IAutoMovieHelperPose): boolean => h.bone === bone,
          );
          // Only floating-point roundoff separates the product from its decimal.
          assert.ok(nclose(helper?.flexion ?? 0, expected, 1e-12), bone);
        }
      }
    }
  });

  test("the lids close to the contact and stop there for any sum of channels and gaze", (): void => {
    const { rig, lids } = syntheticLids();
    const skeleton: IAutoMovieSkeleton = {
      ...rig.skeleton,
      helpers: [...(rig.skeleton.helpers ?? []), ...lids.helpers],
    };
    const add: ReturnType<typeof AutoMovieEngineKinematics.prepareAddJointMotions> =
      AutoMovieEngineKinematics.prepareAddJointMotions(skeleton, lids.expressionJoints);
    const follow = AutoMovieEngineKinematics.prepareResolveHelperFollow(
      skeleton,
      rig.jointAxes,
      rig.restFrames,
    );
    const levels: readonly number[] = [0, 0.5, 1];
    for (const side of lids.sides)
      for (const gaze of [-25, 0, 20, 35])
        for (const blink of levels)
          for (const squint of levels)
            for (const wide of levels) {
              const weight = (channel: string): number =>
                channel.startsWith("eyeBlink")
                  ? blink
                  : channel.startsWith("eyeSquint")
                    ? squint
                    : wide;
              const joints: IAutoMovieJointPose[] = [
                { bone: side.eye, flexion: gaze, abduction: null, twist: 0 },
              ];
              const pose: IAutoMoviePose = follow(
                add(
                  { skeleton: skeleton.id, root: null, joints },
                  lids.expressionJoints.map((row: IAutoMovieExpressionJoint): number => weight(row.channel)),
                ),
              );
              const angle = (bone: AutoMovieSkinHelperBone): number =>
                (pose.helpers ?? []).filter((h) => h.bone === bone).at(-1)?.flexion ?? 0;
              const closing: number = angle(side.upper) - angle(side.lower);
              assert.ok(
                closing <= side.contact + 1e-9,
                `${side.eye} closes ${closing} past ${side.contact} at gaze ${gaze}, blink ${blink}, squint ${squint}, wide ${wide}`,
              );
              if (gaze === 0 && blink === 1 && squint === 0 && wide === 0)
                assert.ok(
                  Math.abs(closing - side.contact) < 1e-9,
                  `${side.eye} blink closes ${closing}, contact ${side.contact}`,
                );
            }
  });
});

describe("blendHumanSkinMotions", (): void => {
  test("solve undoes the blend's linear part", (): void => {
    const motions: IHumanRigidMotion[] = [
      { rotation: normalize([0.1, -0.3, 0.2, 0.9]), translation: [0.01, -0.02, 0.005] },
      { rotation: normalize([-0.2, 0.05, 0.4, 0.8]), translation: [-0.004, 0.003, 0.02] },
    ];
    const point: number[] = [0.03, 1.6, -0.04];
    const shift: number[] = [0.002, -0.001, 0.0035];
    for (const method of ["linear", "dual-quaternion"] as const)
      for (const weights of [
        [0.3, 0.2],
        [0.9, 0.1],
        [0, 0.6],
      ]) {
        const blend = blendHumanSkinMotions(motions, weights, method);
        const back: number[] = [0, 0, 0];
        blend.solve(shift, back);
        const a: number[] = [0, 0, 0];
        const b: number[] = [0, 0, 0];
        blend.apply(point, a);
        blend.apply(
          point.map((c: number, k: number): number => c + back[k]!),
          b,
        );
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(b[k]! - a[k]! - shift[k]!) < 1e-12, `${method} ${weights}`);
      }
  });
});

/** A helper's world frame under a head at rest. */
function world(
  head: IAutoMovieResolvedBone,
  local: { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion },
): { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion } {
  const offset: IAutoMovieVector3 = rotate(head.worldRotation, local.translation);
  return {
    position: {
      x: head.worldPosition.x + offset.x,
      y: head.worldPosition.y + offset.y,
      z: head.worldPosition.z + offset.z,
    },
    rotation: multiply(head.worldRotation, local.rotation),
  };
}

function rotate(q: IAutoMovieQuaternion, p: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * p.z - q.z * p.y);
  const ty: number = 2 * (q.z * p.x - q.x * p.z);
  const tz: number = 2 * (q.x * p.y - q.y * p.x);
  return {
    x: p.x + q.w * tx + (q.y * tz - q.z * ty),
    y: p.y + q.w * ty + (q.z * tx - q.x * tz),
    z: p.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

function normalize(q: AutoMovieQuaternionTuple): AutoMovieQuaternionTuple {
  const length: number = Math.hypot(...q);
  return [q[0] / length, q[1] / length, q[2] / length, q[3] / length];
}
