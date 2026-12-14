import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import { includeHumanCaptureLeftRegions } from "./includeHumanCaptureLeftRegions";

/**
 * Regional views for the comparison with Luna in #5120 and #5121.
 * Inspect the neck, shoulder, axilla,
 * elbow, wrist, hand, spine, hip, groin, knee, ankle and foot, and the face.
 * Limb cameras follow their own joint or terminal chain. The
 * original names stay with the right side.
 */
export const HUMAN_CAPTURE_BODY_REGIONS: readonly IHumanCaptureBodyRegion[] = includeHumanCaptureLeftRegions(
  [
    {
      name: "neck",
      centre: "neck",
      distance: 0.55,
      bones: ["neck", "head"],
      views: ["front", "right", "back", "front-right"],
    },
    {
      name: "shoulder",
      centre: "rightUpperArm",
      distance: 0.7,
      bones: ["rightShoulder", "rightUpperArm"],
      views: ["front", "back", "right", "above"],
    },
    {
      name: "axilla",
      centre: "rightUpperArm",
      distance: 0.55,
      bones: ["rightUpperArm", "rightShoulder"],
      views: ["front-right", "back-right", "right", "below"],
    },
    {
      name: "elbow",
      centre: "rightLowerArm",
      distance: 0.5,
      bones: ["rightLowerArm"],
      views: ["front", "back", "right", "left"],
    },
    {
      name: "wrist",
      centre: "rightHand",
      distance: 0.4,
      bones: ["rightHand", "rightLowerArm"],
      views: ["front", "back", "right", "above"],
    },
    {
      name: "hand",
      span: true,
      centre: "rightHand",
      distance: 0.45,
      bones: [
        "rightThumbMetacarpal",
        "rightThumbProximal",
        "rightThumbDistal",
        "rightIndexProximal",
        "rightIndexIntermediate",
        "rightIndexDistal",
        "rightMiddleProximal",
        "rightMiddleIntermediate",
        "rightMiddleDistal",
        "rightRingProximal",
        "rightRingIntermediate",
        "rightRingDistal",
        "rightLittleProximal",
        "rightLittleIntermediate",
        "rightLittleDistal",
      ],
      views: ["front", "back", "right", "below"],
    },
    {
      name: "spine",
      centre: "chest",
      distance: 1.1,
      bones: ["spine", "chest", "upperChest"],
      views: ["front", "back", "right", "front-right"],
    },
    {
      name: "hip",
      centre: "rightUpperLeg",
      distance: 0.8,
      bones: ["rightUpperLeg"],
      views: ["front", "back", "right", "back-right"],
    },
    {
      name: "groin",
      centre: "hips",
      distance: 0.65,
      bones: ["hips", "rightUpperLeg", "leftUpperLeg"],
      views: ["front", "below", "front-right", "back"],
    },
    {
      name: "knee",
      centre: "rightLowerLeg",
      distance: 0.55,
      bones: ["rightLowerLeg"],
      views: ["front", "back", "right", "left"],
    },
    {
      name: "ankle",
      centre: "rightFoot",
      distance: 0.45,
      bones: ["rightFoot"],
      views: ["front", "back", "right", "left"],
    },
    {
      name: "foot",
      span: true,
      centre: "rightFoot",
      distance: 0.5,
      bones: ["rightToes", "rightFoot"],
      views: ["right", "front", "above", "below"],
    },
    {
      name: "face",
      centre: "head",
      distance: 0.5,
      bones: ["jaw", "rightEye", "leftEye", "head"],
      views: ["front", "right", "front-right", "front-left"],
    },
  ],
);
