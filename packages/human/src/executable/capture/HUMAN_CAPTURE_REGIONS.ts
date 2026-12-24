import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanCaptureRegion } from "./IHumanCaptureRegion";

const SIDES: readonly IHumanCaptureRegion[] = [
  { name: "shoulder", joints: ["rightShoulder", "rightUpperArm"], from: ["front", "back", "right", "above"] },
  // A raised arm hides its armpit from below. Both sides of its plane look past the elbow.
  { name: "axilla", joints: ["rightUpperArm"], from: ["front-right", "back-right", "below", "below-front-right", "below-back-right"] },
  // The trunk hides an elbow across the chest and a knee drawn to it from behind.
  { name: "elbow", joints: ["rightLowerArm"], from: ["front", "back", "right", "left", "back-right"] },
  { name: "wrist", joints: ["rightHand"], from: ["front", "back", "right", "above"] },
  {
    name: "hand",
    bones: [
      "rightHand", "rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal",
      "rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal",
      "rightMiddleProximal", "rightMiddleIntermediate", "rightMiddleDistal",
      "rightRingProximal", "rightRingIntermediate", "rightRingDistal",
      "rightLittleProximal", "rightLittleIntermediate", "rightLittleDistal",
    ],
    from: ["front", "back", "right", "below"],
  },
  { name: "hip", joints: ["rightUpperLeg"], from: ["front", "back", "right", "back-right"] },
  { name: "knee", joints: ["rightLowerLeg"], from: ["front", "back", "right", "left", "back-right"] },
  { name: "ankle", joints: ["rightFoot"], from: ["front", "back", "right", "left"] },
  // Straight from above the trunk hides the foot.
  { name: "foot", bones: ["rightFoot", "rightToes"], from: ["right", "front", "above-front", "below"] },
];

/** The regions of the close-ups. Those of the left side reflect those of the right. */
export const HUMAN_CAPTURE_REGIONS: readonly IHumanCaptureRegion[] = [
  { name: "neck", joints: ["neck", "head"], from: ["front", "right", "back", "front-right"] },
  { name: "spine", bones: ["spine", "chest", "upperChest"], from: ["front", "back", "right", "front-right"] },
  { name: "pelvis", bones: ["hips"], from: ["front", "back", "right", "below"] },
  { name: "groin", joints: ["rightUpperLeg", "leftUpperLeg"], from: ["front", "below", "front-right", "back"] },
  {
    name: "face", bones: ["head", "jaw", "leftEye", "rightEye"], fixed: "head",
    from: ["front", "right", "front-right", "front-left"],
  },
  ...SIDES,
  ...SIDES.map(({ name, bones, joints, from }: IHumanCaptureRegion): IHumanCaptureRegion => ({
    name: `left-${name}`,
    ...(bones && { bones: bones.map(reflect) }),
    ...(joints && { joints: joints.map(reflect) }),
    from: from.map((view: string): string =>
      view.replace(/left|right/gu, (side: string): string => side === "left" ? "right" : "left")),
  })),
];

function reflect(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
  return bone.replace(/^right/u, "left") as AutoMovieHumanoidBone;
}
