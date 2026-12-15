import type { IHumanCaptureCloseupEntry } from "./IHumanCaptureCloseupEntry";

/**
 * Twelve tight joint close-up camera shots paired with extreme ROM poses for
 * high-resolution visual inspection of every deformation hotspot:
 * shoulder/axilla overhead front & back, behind-back rear scapula, T-pose
 * shoulder front & back, deep squat hip/knee side & back, wide split groin
 * front & back, hand fist & wide splay close-up, forearm twist close-up,
 * and face/jaw close-up portrait.
 */
export const HUMAN_CAPTURE_CLOSEUPS: readonly IHumanCaptureCloseupEntry[] = [
  {
    name: "shoulder-overhead-front",
    poseIndex: 2,
    eye: [0, 1.38, 0.95],
    target: [0, 1.38, 0],
  },
  {
    name: "shoulder-overhead-back",
    poseIndex: 2,
    eye: [0, 1.38, -0.95],
    target: [0, 1.38, 0],
  },
  {
    name: "shoulder-behind-back-scapula",
    poseIndex: 3,
    eye: [0.35, 1.32, -0.9],
    target: [0, 1.32, 0],
  },
  {
    name: "shoulder-tpose-front",
    poseIndex: 1,
    eye: [0, 1.35, 1.0],
    target: [0, 1.35, 0],
  },
  {
    name: "hip-deep-squat-side",
    poseIndex: 7,
    eye: [-1.15, 0.72, 0.35],
    target: [0, 0.72, 0.15],
  },
  {
    name: "hip-deep-squat-back",
    poseIndex: 7,
    eye: [0, 0.76, -1.15],
    target: [0, 0.76, 0],
  },
  {
    name: "hip-wide-split-groin-front",
    poseIndex: 9,
    eye: [0, 0.86, 0.95],
    target: [0, 0.86, 0],
  },
  {
    name: "hip-wide-split-glutes-back",
    poseIndex: 9,
    eye: [0, 0.86, -0.95],
    target: [0, 0.86, 0],
  },
  {
    name: "knee-popliteal-athletic-side",
    poseIndex: 15,
    eye: [-1.25, 0.65, 0.1],
    target: [0, 0.65, 0.05],
  },
  {
    name: "hand-fist-and-splay-closeup",
    poseIndex: 13,
    eye: [0, 1.4, 1.05],
    target: [0, 1.38, 0.25],
  },
  {
    name: "forearm-twist-closeup",
    poseIndex: 6,
    eye: [0, 1.12, 1.22],
    target: [0, 1.1, 0.2],
  },
  {
    name: "face-jaw-portrait-closeup",
    poseIndex: 14,
    eye: [0.16, 1.54, 0.58],
    target: [0, 1.53, 0.05],
  },
];
