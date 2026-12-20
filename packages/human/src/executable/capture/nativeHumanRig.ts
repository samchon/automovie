import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../internal/foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanCalibrationRig } from "../../internal/model/humanCalibrationRig";
import { deriveHumanJawRig } from "../../internal/skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../../internal/skin-rig/deriveHumanSkinSkeleton";
import type { IAutoMovieHumanF1 } from "../../internal/native-body/f1-contracts/IAutoMovieHumanF1";

/**
 * Project a symmetric native assembly's placement frames onto the shared
 * anatomical paths. The authored half is right in the skin chart. Only the
 * calibration coordinates reverse Z. Each supplied digit endpoint follows
 * the same local datum as its conic family.
 */
export function nativeHumanRig(
  placed: Pick<IAutoMovieHumanF1.IAssembly, "frames" | "point">,
  mouth: IAutoMovieHumanOralAnatomy,
) {
  type P = AutoMovieVector3Tuple;
  const mix = AutoMovieGeometryCurveMath64.mix;
  const marks = deriveHumanSkinSkeleton.landmarks(placed.frames);
  const eye = placed.frames.get("eye")!.origin;
  const jaw = deriveHumanJawRig(eye, mouth);
  const bones: IAutoMovieHumanCalibrationBone[] = [];
  function add(bone: string, parent: string | null, position: P, toward: P): void {
    bones.push({ bone, parent, position, toward, tip: null });
  }
  function mm([x, y, z]: P): P {
    return [1000 * x, 1000 * y, 1000 * z];
  }
  const head = mm(marks.headFrame.origin);
  const neck = mm(marks.neckFrame.origin);
  // Same atlas convention as humanSkeletonLawComplete. The unobserved
  // vertebral and shoulder pivots follow the registered SOMA-X template.
  const atlas = mix(neck, head, 0.85);
  const spine = mm(marks.spineFrame.origin);
  const chest = mm(marks.chestFrame.origin);
  add("hips", null, placed.frames.get("pelvis")!.origin, spine);
  add("spine", "hips", spine, chest);
  add("chest", "spine", chest, neck);
  add("neck", "chest", neck, atlas);
  add("atlas", "neck", atlas, head);
  add("head", "atlas", head, placed.point("axisCrown"));
  add("jaw", "head", mm(jaw.pivot), mm(jaw.incisor));

  for (const side of ["left", "right"] as const) {
    function reflect([x, y, z]: P): P {
      return [x, y, side === "left" ? z : -z];
    }
    function at(name: string): P {
      return reflect(placed.point(name));
    }
    const center = reflect(eye);
    // Eye orientation follows the optical axis in its own placement frame.
    const forward = reflect(placed.frames.get("eye")!.axes[0]);
    const gaze = 0.03 * placed.point("axisCrown")[1];
    add(side + "Eye", "head", center, center.map((v, i) => v + gaze * forward[i]!) as P);
    add(side + "Shoulder", "chest", reflect(mm(marks.place("rightShoulder"))), at("upperarm"));
    add(side + "Scapula", side + "Shoulder", at("upperarm"), at("lowerarm"));
    add(side + "UpperArm", side + "Scapula", at("upperarm"), at("lowerarm"));
    add(side + "LowerArm", side + "UpperArm", at("lowerarm"), at("hand"));
    add(side + "Hand", side + "LowerArm", at("hand"), at("middle1"));
    for (const [id, digit] of [
      ["thumb", "Thumb"], ["index", "Index"], ["middle", "Middle"],
      ["ring", "Ring"], ["pinky", "Little"],
    ]) {
      const root = side + digit;
      const first = root + (id === "thumb" ? "Metacarpal" : "Proximal");
      const second = root + (id === "thumb" ? "Proximal" : "Intermediate");
      add(first, side + "Hand", at(id + "1"), at(id + "2"));
      add(second, first, at(id + "2"), at(id + "3"));
      add(root + "Distal", second, at(id + "3"), at(id + "End"));
    }
    const ankle = at("foot");
    const ball = at("footBall");
    // Same placement on the ankle-to-ball segment as humanSkeletonLawBody.
    const mid = mix(ankle, ball, 0.4);
    add(side + "UpperLeg", "hips", at("thigh"), at("calf"));
    add(side + "LowerLeg", side + "UpperLeg", at("calf"), ankle);
    add(side + "Foot", side + "LowerLeg", ankle, ball);
    add(side + "Subtalar", side + "Foot", ankle, mid);
    add(side + "Midfoot", side + "Subtalar", mid, ball);
    for (const [i, id] of ["big", "index", "middle", "ring", "little"].entries()) {
      const root = side + (i ? "Toe" + (i + 1) : "Hallux");
      const start = at(id + "toe1");
      const ip = at(id + "toe2");
      const end = at(id + "toeEnd");
      add(root + "Proximal", side + "Midfoot", start, ip);
      if (!i) add(root + "Distal", root + "Proximal", ip, end);
      else {
        // The two-link sketch measures the first hinge only. Subdivide
        // its last link by MPFB2's conditional distal interphalangeal share.
        const [pip, dip] = HUMAN_FOOT_PRIOR_PRIOR.toes[i]!.joints;
        const distal = mix(ip, end, (dip! - pip!) / (1 - pip!));
        add(root + "Intermediate", root + "Proximal", ip, distal);
        add(root + "Distal", root + "Intermediate", distal, end);
      }
    }
  }
  return humanCalibrationRig(bones, "human.skeleton");
}
