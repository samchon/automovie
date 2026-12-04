import type { IAutoMovieHumanF1Frames } from "@automovie/interface";

export const ANGLES: readonly IAutoMovieHumanF1Frames.IAngles[] = [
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
