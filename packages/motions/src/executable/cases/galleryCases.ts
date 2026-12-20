import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanBonePlacement,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { galleryCaseFist } from "./internal/galleryCaseFist";
import { galleryCaseZero } from "./internal/galleryCaseZero";
import { requireValue } from "./requireValue";

/*
 * Inspection cases of the polygon man itself: `gallery` shows one body in
 * single-joint clinical poses (each instant one pose), and `bodies` stands the
 * three fixture bodies side by side at clinical neutral.
 */
export function galleryCases(): IMotionCaptureCase[] {
  const location = {
    file: "packages/motions/src/executable/cases/galleryCases.ts",
    line: 22,
    column: 3,
  };
  const compiler = new AutoMovieCompiler();
  try {
    const subject = captureBody("m-average", location);
    const bones = requireValue(compiler.model.product(subject, { type: "polygonBind" }));
    const profile = requireValue(compiler.model.product(subject, { type: "profile" }));
    const humanoid = requireValue(compiler.model.product(subject, { type: "humanoid" }));
    const rig = requireValue(compiler.motion.prepareRig({ skeleton: humanoid.skeleton }));
    const poses: IGalleryCasesPosesItem[] = [
      { label: "neutral", joints: {} },
      { label: "L sh flex 90", joints: { leftUpperArm: [90, 0, 0] } },
      { label: "R sh abd 90", joints: { rightUpperArm: [0, 90, 0] } },
      {
        label: "L elbow 90 pron 90",
        joints: { leftUpperArm: [30, 0, 0], leftLowerArm: [90, 0, 90] },
      },
      { label: "R fist", joints: galleryCaseFist("right") },
      {
        label: "R hip 90 knee 90",
        joints: { rightUpperLeg: [90, 0, 0], rightLowerLeg: [90, 0, 0] },
      },
      { label: "L hip abd 45", joints: { leftUpperLeg: [0, 45, 0] } },
      {
        label: "ankles",
        joints: { leftFoot: [20, 0, 0], rightFoot: [-40, 0, 0] },
      },
      {
        label: "trunk",
        joints: {
          spine: [20, 0, 0],
          chest: [10, 0, 20],
          neck: [0, 0, 20],
          head: [-10, 0, 0],
        },
      },
      { label: "T rest (no joints)", joints: {} },
    ];
    const resolved = poses.map((_, index) => {
      const pose: IAutoMoviePose = index === poses.length - 1
        ? { skeleton: humanoid.skeleton.id, root: null, joints: [] }
        : galleryCaseZero({ skeleton: humanoid.skeleton }, poses[index]!.joints);
      const sample = requireValue(rig.read({ pose }));
      return { sample, placed: toPolygonPose(bones, humanoid.joints, sample.bones) };
    });
    const hand = joint(resolved[1]!.sample.bones, "leftHand");
    const knee = joint(resolved[5]!.sample.bones, "rightLowerLeg");
    const gallery: IMotionCaptureCase = {
      name: "gallery",
      times: poses.map(
        (p, i): IMotionCaptureCase.ITime => ({
          time: i,
          label: p.label,
        }),
      ),
      performers: [
        {
          id: "a",
          body: { bones, profile },
          pose: (t: number) => ({ posed: resolved[Math.round(t)]!.placed }),
        },
      ],
      verdicts: [
        {
          name: "left forward flexion lifts the hand on the anatomical left, in front",
          passed: hand.x > 0.1 && hand.z > 0.4 && Math.abs(hand.y - 1.44) < 0.1,
          detail: `left hand at (${hand.x.toFixed(3)}, ${hand.y.toFixed(3)}, ${hand.z.toFixed(3)})`,
        },
        {
          name: "right hip flexion carries the right knee forward on the right",
          passed: knee.x < -0.05 && knee.z > 0.3,
          detail: `right knee at (${knee.x.toFixed(3)}, ${knee.y.toFixed(3)}, ${knee.z.toFixed(3)})`,
        },
      ],
    };
    const bodies: IMotionCaptureCase = {
      name: "bodies",
      times: [{ time: 0, label: "neutral" }],
      performers: (["f-small", "m-average", "m-tall"] as const).map(
        (id: string, i: number): IMotionCaptureCase.IPerformer => {
          const item = captureBody(id, location);
          const itemBones = requireValue(compiler.model.product(item, { type: "polygonBind" }));
          const itemProfile = requireValue(compiler.model.product(item, { type: "profile" }));
          const itemHumanoid = requireValue(compiler.model.product(item, { type: "humanoid" }));
          const itemRig = requireValue(compiler.motion.prepareRig({ skeleton: itemHumanoid.skeleton }));
          const neutral = requireValue(itemRig.read({
            pose: {
              ...galleryCaseZero({ skeleton: itemHumanoid.skeleton }, {}),
              root: {
                translation: { x: (i - 1) * 0.8, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            },
          }));
          const placed = toPolygonPose(itemBones, itemHumanoid.joints, neutral.bones);
          return {
            id,
            body: { bones: itemBones, profile: itemProfile },
            pose: () => ({ posed: placed }),
          };
        },
      ),
    };
    return [gallery, bodies];
  } finally {
    compiler.close();
  }
}

interface IGalleryCasesPosesItem {
  label: string;
  joints: Partial<Record<AutoMovieHumanoidBone, [number, number, number]>>;
}

function joint(bones: readonly IAutoMovieResolvedBone[], bone: string): IAutoMovieVector3 {
  const found = bones.find((entry) => entry.bone === bone);
  if (found === undefined) throw new Error(`Missing resolved bone ${bone}.`);
  return found.worldPosition;
}

function toPolygonPose(
  bind: readonly { bone: string; position: readonly [number, number, number] }[],
  joints: readonly { bone: string; carrier: string }[],
  resolved: readonly IAutoMovieResolvedBone[],
): IAutoMovieHumanBonePlacement[] {
  const carrierOf = new Map(joints.map((row) => [row.bone, row.carrier]));
  const byBone = new Map<string, IAutoMovieResolvedBone>(resolved.map((row) => [row.bone, row]));
  return bind.map((bone): IAutoMovieHumanBonePlacement => {
    const carrier = byBone.get(carrierOf.get(bone.bone) ?? bone.bone);
    if (carrier === undefined)
      return {
        bone: bone.bone,
        position: { x: bone.position[0], y: bone.position[1], z: bone.position[2] },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    // Convert canonical world (+Z forward, +X left) into Human display (+X forward, +Z left).
    const { x, y, z } = carrier.worldPosition;
    const r = carrier.worldRotation;
    return {
      bone: bone.bone,
      position: { x: z, y, z: x },
      rotation: { x: -r.z, y: -r.y, z: -r.x, w: r.w },
    };
  });
}
