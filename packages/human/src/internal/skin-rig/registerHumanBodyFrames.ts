import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameFromXY } from "../kinematics/segment-frame/humanSegmentFrameFromXY";
import { humanSegmentFrameFromYX } from "../kinematics/segment-frame/humanSegmentFrameFromYX";
import { humanSegmentFrameFromYZ } from "../kinematics/segment-frame/humanSegmentFrameFromYZ";

/**
 * Register the body law's +Z left bind in the skin's +Z right space.
 * Positions and polar vectors reflect once. Build proper rotations from
 * the reflected directions, since a cross product is an axial vector.
 *
 * Use the same Wu et al. segment conventions as buildHumanSegmentFrames.
 * The body law supplies material directions and the elbow flexion plane
 * in place of observed styloids and epicondyles. Preserve those conventions
 * as geometric estimates. Only joint centres are direct bind observations.
 */
export function registerHumanBodyFrames(
  body: IAutoMovieHumanBodyPreparation.IOutput,
): {
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  leftFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
} {
  const bones = new Map<string, IAutoMovieHumanCalibrationBone>();
  for (const bone of body.anatomy.bones) bones.set(bone.bone, bone);
  function point(name: string): AutoMovieVector3Tuple {
    const bone = bones.get(name);
    if (bone === undefined) throw new Error(`Missing body bind joint: ${name}`);
    return reflect(bone.position);
  }
  const rest = body.limbRest();
  const frames = limb("right");
  frames.set("pelvis", parallel(point("hips")));
  frames.set("spine", parallel(point("spine")));
  frames.set("chest", parallel(point("chest")));
  frames.set("thorax", parallel(point("neck")));
  frames.set("head", parallel(point("head")));
  return { frames, leftFrames: limb("left") };

  function limb(
    side: "left" | "right",
  ): Map<string, IAutoMovieHumanSegmentFrame> {
    const result = new Map<string, IAutoMovieHumanSegmentFrame>();
    const sign = side === "right" ? 1 : -1;
    const hand = body.anatomy.hands[side];
    const shoulder = point(`${side}UpperArm`);
    const elbow = point(`${side}LowerArm`);
    const wrist = point(`${side}Hand`);
    const proximal = V.sub(shoulder, elbow);
    const distal = V.sub(wrist, elbow);
    const radial = V.scale(reflect(hand.frame.across), sign);
    result.set("eye", parallel(point(`${side}Eye`)));
    result.set("clavicle", parallel(point(`${side}Shoulder`)));
    result.set("humerus", humanSegmentFrameFromYX(shoulder, proximal, distal));
    result.set(
      "forearm",
      humanSegmentFrameFromYZ(elbow, V.sub(elbow, wrist), radial),
    );
    const palm = humanSegmentFrameFromYZ(
      wrist,
      V.scale(reflect(hand.frame.along), -1),
      radial,
    );
    result.set("hand", palm);

    for (const name of [
      "Index",
      "Middle",
      "Ring",
      "Little",
      "Thumb",
    ] as const) {
      const thumb = name === "Thumb";
      const role = name === "Little" ? "pinky" : name.toLowerCase();
      const points = (thumb ? hand.thumb : hand.fingers[name]).centres.map(
        reflect,
      );
      const keys = thumb
        ? ["metacarpal", "proximal", "distal"]
        : ["proximal", "middle", "distal"];
      // The thumb's first palmar axis points toward the ulnar side.
      let hint = thumb ? V.scale(palm.axes[2], -sign) : palm.axes[2];
      for (let i = 0; i < keys.length; ++i) {
        const origin = points[i]!;
        const y = V.sub(origin, points[i + 1]!);
        const frame = thumb
          ? humanSegmentFrameFromYX(origin, y, hint)
          : humanSegmentFrameFromYZ(origin, y, hint);
        result.set(`${role}.${keys[i]}`, frame);
        hint = frame.axes[thumb ? 0 : 2];
      }
    }

    const hip = point(`${side}UpperLeg`);
    const knee = point(`${side}LowerLeg`);
    const ankle = point(`${side}Foot`);
    const foot = rest.leg(side).foot;
    const malleoli = foot.malleoli;
    // The standing femur faces forward. The actual ankle line supplies
    // tibial torsion, and the ankle-to-ball projection sets foot heading.
    result.set(
      "femur",
      humanSegmentFrameFromYX(hip, V.sub(hip, knee), [1, 0, 0]),
    );
    result.set(
      "tibia",
      humanSegmentFrameFromYZ(
        knee,
        V.sub(knee, ankle),
        V.scale(reflect(V.sub(malleoli.lateral, malleoli.medial)), sign),
      ),
    );
    const floor = humanSegmentFrameFromYX(
      ankle,
      [0, 1, 0],
      reflect(V.sub(foot.ball, foot.ankle)),
    );
    result.set("foot", floor);
    for (
      const [i, role] of
      ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"].entries()
    ) {
      const name = i === 0 ? "Hallux" : `Toe${i + 1}`;
      const origin = point(`${side}${name}Proximal`);
      const joints = foot.toes[i]!;
      result.set(
        `${role}.proximal`,
        humanSegmentFrameFromXY(
          origin,
          reflect(V.sub(joints[1]!, joints[0]!)),
          floor.axes[1],
        ),
      );
    }
    return result;
  }
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [x, y, -z];
}

function parallel(origin: AutoMovieVector3Tuple): IAutoMovieHumanSegmentFrame {
  return {
    origin,
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  };
}
