import type {
  IAutoMovieHumanF1Frames,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1Frames";

/**
 * The joints ISB writes angles for, with their sequences, each angle named for its positive sense.
 *
 * Read in the published text (2026-11-14): the shoulder, Wu et al. 2005 2.4.7, "plane of elevation, 0 degrees is abduction, 90 degrees
 * is forward flexion", "elevation (negative)" and axial rotation "endo- or internal-rotation (positive)"; the elbow, 3.4.1, "flexion
 * (positive) and hyperextension (negative)", the carrying angle, "pronation (positive) and supination (negative)"; the ankle, Wu et
 * al. 2002 3.5, "dorsiflexion (positive)", "inversion (positive)", "internal rotation (positive)". For the hip, Wu et al. 2002 4.5
 * names "flexion or extension", "adduction or abduction" and "internal or external rotation" without a sign, and the paper has no knee
 * section (ankle, hip and spine only): the hip's and the knee's names are the sense of a positive rotation about the axes ISB defines
 * (about the parent's Z to the right, a positive turn carries the femur's distal end forward, flexion, and the tibia's forward too,
 * extension), since Grood and Suntay 1983, whom the knee follows, could not be reached. The wrist's section was not read.
 */
export const HUMAN_F1_FRAMES_ANGLES: readonly IAutoMovieHumanF1Frames.IAngles[] = [
  {
    joint: "shoulder",
    segment: "humerus",
    sequence: "YXY",
    names: ["plane of elevation", "elevation", "axial rotation"],
  },
  {
    joint: "elbow",
    segment: "forearm",
    sequence: "ZXY",
    names: ["flexion", "carrying angle", "pronation"],
  },
  {
    joint: "wrist",
    segment: "hand",
    sequence: "ZXY",
    names: ["flexion", "ulnar deviation", "axial rotation"],
  },
  {
    joint: "hip",
    segment: "femur",
    sequence: "ZXY",
    names: ["flexion", "adduction", "internal rotation"],
  },
  {
    joint: "knee",
    segment: "tibia",
    sequence: "ZXY",
    names: ["extension", "adduction", "internal rotation"],
  },
  {
    joint: "ankle",
    segment: "foot",
    sequence: "ZXY",
    names: ["dorsiflexion", "inversion", "internal rotation"],
  },
];
