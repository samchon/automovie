import type { IHumanPolygonPoseCase } from "./IHumanPolygonInspection";

/**
 * Five deterministic articulated poses in clinical degrees
 * (`AutoMovieHumanoidRestFrame`: upper-arm abduction 0 = arms down, 90 = T-pose,
 * 180 = overhead; positive knee/elbow/hip/finger flexion bends anatomically;
 * positive foot flexion dorsiflexes).
 */
export const HUMAN_POLYGON_POSES: readonly IHumanPolygonPoseCase[] = [
  {
    name: "t-pose",
    description: "Canonical neutral T-pose at rest",
    pose: { root: null, joints: [] },
    clinical: {
      arms: {
        left: { shoulder: { abduction: 90 } },
        right: { shoulder: { abduction: 90 } },
      },
    },
  },
  {
    name: "arms-bent",
    description: "Shoulders at 45 deg abduction / 30 deg flexion, elbows flexed 90 deg, wrists and fingers curled",
    pose: {
      root: null,
      joints: [
        { bone: "leftUpperArm", flexion: 30, abduction: 45, twist: 15 },
        { bone: "leftLowerArm", flexion: 90, abduction: null, twist: 20 },
        { bone: "leftHand", flexion: 20, abduction: 10, twist: null },
        { bone: "leftIndexProximal", flexion: 45, abduction: null, twist: null },
        { bone: "leftIndexIntermediate", flexion: 55, abduction: null, twist: null },
        { bone: "leftMiddleProximal", flexion: 50, abduction: null, twist: null },
        { bone: "leftMiddleIntermediate", flexion: 60, abduction: null, twist: null },
        { bone: "leftThumbProximal", flexion: 35, abduction: 20, twist: null },
        { bone: "rightUpperArm", flexion: 30, abduction: 45, twist: 15 },
        { bone: "rightLowerArm", flexion: 90, abduction: null, twist: 20 },
        { bone: "rightHand", flexion: 20, abduction: 10, twist: null },
        { bone: "neck", flexion: 8, abduction: null, twist: -12 },
      ],
    },
  },
  {
    name: "stride-squat",
    description: "Hip and knee flexion stride with ankle dorsiflexion/plantarflexion, trunk lean and counter-swinging arms",
    pose: {
      root: null,
      joints: [
        { bone: "spine", flexion: 10, abduction: null, twist: 6 },
        { bone: "chest", flexion: 6, abduction: null, twist: 8 },
        { bone: "leftUpperLeg", flexion: 55, abduction: 8, twist: null },
        { bone: "leftLowerLeg", flexion: 65, abduction: null, twist: null },
        { bone: "leftFoot", flexion: 15, abduction: null, twist: null },
        { bone: "rightUpperLeg", flexion: -15, abduction: 6, twist: null },
        { bone: "rightLowerLeg", flexion: 30, abduction: null, twist: null },
        { bone: "rightFoot", flexion: -12, abduction: null, twist: null },
        { bone: "leftUpperArm", flexion: -20, abduction: 22, twist: null },
        { bone: "leftLowerArm", flexion: 50, abduction: null, twist: null },
        { bone: "rightUpperArm", flexion: 45, abduction: 25, twist: null },
        { bone: "rightLowerArm", flexion: 70, abduction: null, twist: null },
      ],
    },
  },
  {
    name: "asymmetric-reach",
    description: "Left arm raised overhead and bent, right arm forward and flexed, left knee lifted and head turned",
    pose: {
      root: null,
      joints: [
        { bone: "spine", flexion: -4, abduction: 6, twist: -10 },
        { bone: "neck", flexion: -6, abduction: 6, twist: 20 },
        { bone: "head", flexion: 6, abduction: null, twist: 14 },
        { bone: "leftUpperArm", flexion: 25, abduction: 135, twist: -15 },
        { bone: "leftLowerArm", flexion: 45, abduction: null, twist: 15 },
        { bone: "leftHand", flexion: -12, abduction: null, twist: null },
        { bone: "rightUpperArm", flexion: 55, abduction: 35, twist: 20 },
        { bone: "rightLowerArm", flexion: 95, abduction: null, twist: 25 },
        { bone: "leftUpperLeg", flexion: 45, abduction: 10, twist: null },
        { bone: "leftLowerLeg", flexion: 75, abduction: null, twist: null },
        { bone: "leftFoot", flexion: -15, abduction: null, twist: null },
      ],
    },
  },
  {
    name: "hand-foot-articulation",
    description: "Forward flexed left elbow for hand/finger close-up and plantarflexed left ankle/toes",
    pose: {
      root: null,
      joints: [
        { bone: "leftUpperArm", flexion: 50, abduction: 35, twist: 15 },
        { bone: "leftLowerArm", flexion: 75, abduction: null, twist: 30 },
        { bone: "leftHand", flexion: -15, abduction: 10, twist: null },
        { bone: "leftThumbMetacarpal", flexion: 25, abduction: 25, twist: null },
        { bone: "leftThumbProximal", flexion: 40, abduction: null, twist: null },
        { bone: "leftThumbDistal", flexion: 45, abduction: null, twist: null },
        { bone: "leftIndexProximal", flexion: 20, abduction: 8, twist: null },
        { bone: "leftIndexIntermediate", flexion: 35, abduction: null, twist: null },
        { bone: "leftMiddleProximal", flexion: 45, abduction: null, twist: null },
        { bone: "leftMiddleIntermediate", flexion: 65, abduction: null, twist: null },
        { bone: "leftRingProximal", flexion: 65, abduction: null, twist: null },
        { bone: "leftRingIntermediate", flexion: 75, abduction: null, twist: null },
        { bone: "leftLittleProximal", flexion: 75, abduction: -8, twist: null },
        { bone: "leftLittleIntermediate", flexion: 80, abduction: null, twist: null },
        { bone: "leftUpperLeg", flexion: 25, abduction: 6, twist: null },
        { bone: "leftLowerLeg", flexion: 45, abduction: null, twist: null },
        { bone: "leftFoot", flexion: -20, abduction: null, twist: null },
        { bone: "leftToes", flexion: 25, abduction: null, twist: null },
      ],
    },
  },
];
