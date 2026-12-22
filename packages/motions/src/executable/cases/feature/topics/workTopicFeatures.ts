import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Offices, trades, crafts, rites and personal habits. */
export const workTopicFeatures: readonly MotionTopicFamily[] = [
  ["office", async () => (await import("../officeFeatures")).officeFeatures()],
  ["tech", async () => (await import("../techFeatures")).techFeatures()],
  ["service", async () => (await import("../serviceFeatures")).serviceFeatures()],
  ["logistics", async () => (await import("../logisticsFeatures")).logisticsFeatures()],
  ["outdoor", async () => (await import("../outdoorFeatures")).outdoorFeatures()],
  ["face", async () => (await import("../faceFeatures")).faceFeatures()],
  ["wardrobe", async () => (await import("../wardrobeFeatures")).wardrobeFeatures()],
  ["ritual",async () => (await import("../ritualFeatures")).ritualFeatures()],
  ["habit",async () => (await import("../habitFeatures")).habitFeatures()],
];
