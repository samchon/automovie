import type { AutoMovieHumanPoseChannelTemplate } from "@automovie/interface";

/**
 * Existing axial, pelvis, leg and foot rows preserve literal joint identities.
 */
export const HUMAN_POSE_AXIAL_CHANNELS = [
  ["spine.thoracic.flexion", "chest", "flexion", 1, -10, 30],
  ["spine.thoracic.lateralFlexion", "chest", "abduction", -1, -15, 15],
  ["spine.thoracic.rotation", "chest", "twist", 1, -40, 40],
  ["spine.lumbar.flexion", "spine", "flexion", 1, -15, 50],
  ["spine.lumbar.lateralFlexion", "spine", "abduction", -1, -20, 20],
  ["spine.lumbar.rotation", "spine", "twist", 1, -5, 5],
  ["pelvis.tilt", "hips", "flexion", 1, -90, 90],
  ["pelvis.obliquity", "hips", "abduction", 1, -90, 90],
  ["pelvis.rotation", "hips", "twist", 1, -180, 180],
  ["legs.<side>.hip.flexion", "<side>UpperLeg", "flexion", 1, -17.75, 132.1],
  ["legs.<side>.hip.abduction", "<side>UpperLeg", "abduction", 1, -20, 40],
  ["legs.<side>.hip.rotation", "<side>UpperLeg", "twist", 1, -45, 45],
  ["legs.<side>.knee.flexion", "<side>LowerLeg", "flexion", 1, -1.3, 139.8],
  ["legs.<side>.knee.rotation", "<side>LowerLeg", "twist", 1, -25, 35],
  ["legs.<side>.ankle.dorsiflexion", "<side>Foot", "flexion", 1, -58.35, 13.25],
  [
    "legs.<side>.foot.subtalarInversion",
    "<side>Subtalar",
    "abduction",
    -1,
    -5,
    5,
  ],
  [
    "legs.<side>.foot.midfootSupination",
    "<side>Midfoot",
    "abduction",
    -1,
    -15,
    35,
  ],
  [
    "legs.<side>.foot.hallux.mtpFlexion",
    "<side>HalluxProximal",
    "flexion",
    1,
    -70,
    45,
  ],
  [
    "legs.<side>.foot.hallux.mtpAbduction",
    "<side>HalluxProximal",
    "abduction",
    1,
    -15,
    15,
  ],
  [
    "legs.<side>.foot.hallux.ipFlexion",
    "<side>HalluxDistal",
    "flexion",
    1,
    0,
    90,
  ],
] as const satisfies readonly (readonly [
  AutoMovieHumanPoseChannelTemplate,
  string,
  "flexion" | "abduction" | "twist" | "forward" | "lateral",
  1 | -1,
  number,
  number,
])[];
