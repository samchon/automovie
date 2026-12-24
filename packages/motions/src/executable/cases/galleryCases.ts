import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieError,
  IAutoMovieHumanBonePlacement,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../internal/test/here";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { galleryCaseFist } from "./internal/galleryCaseFist";
import { galleryCaseZero } from "./internal/galleryCaseZero";
import { requireValue } from "./requireValue";
import { takeValue } from "./takeValue";

/*
 * Inspection cases of the polygon man itself: `gallery` shows one body in
 * single-joint clinical poses (each instant one pose), and `bodies` stands the
 * three fixture bodies side by side at clinical neutral.
 */
export function galleryCases(): IMotionCaptureCase[] {
  const location = here();
  const compiler = new AutoMovieCompiler();
  try {
    const subject = captureBody("m-average", location);
    const found: IAutoMovieError[] = [];
    const bones = takeValue(compiler.model.product(subject, { type: "polygonBind" }), found);
    const humanoid = takeValue(compiler.model.product(subject, { type: "humanoid" }), found);
    const rig = requireValue(compiler.motion.query.prepareRig({ skeleton: humanoid.skeleton }));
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
    const arm = limb(resolved[1]!.sample.bones, "leftUpperArm", "leftHand");
    const thigh = limb(resolved[5]!.sample.bones, "rightUpperLeg", "rightLowerLeg");
    const gallery: IMotionCaptureCase = {
      name: "gallery",
      diagnostics: found,
      times: poses.map(
        (p, i): IMotionCaptureCase.ITime => ({
          time: i,
          label: p.label,
        }),
      ),
      performers: [
        {
          id: "a",
          body: { id: subject.id, bones },
          pose: (t: number) => ({ posed: resolved[Math.round(t)]!.placed }),
        },
      ],
      verdicts: [
        {
          name: "left forward flexion lifts the arm on the anatomical left, level and in front",
          passed: arm.root.x > 0 && arm.offAhead <= LEVEL,
          detail: `${arm.offAhead.toFixed(1)} deg off straight ahead, the shoulder at x ${arm.root.x.toFixed(3)}`,
        },
        {
          name: "right hip flexion carries the right thigh forward on the right, level",
          passed: thigh.root.x < 0 && thigh.offAhead <= LEVEL,
          detail: `${thigh.offAhead.toFixed(1)} deg off straight ahead, the hip at x ${thigh.root.x.toFixed(3)}`,
        },
      ],
    };
    const others: IAutoMovieError[] = [];
    const bodies: IMotionCaptureCase = {
      name: "bodies",
      diagnostics: others,
      times: [{ time: 0, label: "neutral" }],
      performers: (["f-small", "m-average", "m-tall"] as const).map(
        (id: string, i: number): IMotionCaptureCase.IPerformer => {
          const item = captureBody(id, location);
          const itemBones = takeValue(compiler.model.product(item, { type: "polygonBind" }), others);
          const itemHumanoid = takeValue(compiler.model.product(item, { type: "humanoid" }), others);
          const itemRig = requireValue(compiler.motion.query.prepareRig({ skeleton: itemHumanoid.skeleton }));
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
            body: { id: item.id, bones: itemBones },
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

/**
 * Degrees a limb turned by 90 may lie off straight ahead. An arm at clinical zero hangs
 * with its elbow's carrying angle, about 11 degrees in men (abstract of Paraskevas et al.
 * 2004, Surg Radiol Anat 26:19), of which the line from shoulder to wrist shows half.
 */
const LEVEL = 10;

/** Where a limb begins, and the angle of the line to its other joint from the body's front, +Z. */
function limb(
  bones: readonly IAutoMovieResolvedBone[], from: AutoMovieHumanoidBone, to: AutoMovieHumanoidBone,
): { root: IAutoMovieVector3; offAhead: number } {
  const [root, tip] = [from, to].map((bone) => {
    const found = bones.find((entry) => entry.bone === bone);
    if (found === undefined) throw new Error(`Missing resolved bone ${bone}.`);
    return found.worldPosition;
  }) as [IAutoMovieVector3, IAutoMovieVector3];
  const way = AutoMovieGeometryVector3.subtract(tip, root);
  return { root, offAhead: (Math.atan2(Math.hypot(way.x, way.y), way.z) * 180) / Math.PI };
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
