import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Offices, trades, crafts, rites and personal habits. */
export const workTopicFeatures: readonly MotionTopicFamily[] = [
  ["task", async () => (await import("../taskFeatures")).taskFeatures()],
  ["variation", async () => (await import("../variationFeatures")).variationFeatures()],
  ["grasp", async () => (await import("../graspFeatures")).graspFeatures()],
  ["pushPull", async () => (await import("../pushPullFeatures")).pushPullFeatures()],
  ["office", async () => (await import("../officeFeatures")).officeFeatures()],
  ["tech", async () => (await import("../techFeatures")).techFeatures()],
  ["service", async () => (await import("../serviceFeatures")).serviceFeatures()],
  ["logistics", async () => (await import("../logisticsFeatures")).logisticsFeatures()],
  ["outdoor", async () => (await import("../outdoorFeatures")).outdoorFeatures()],
  ["face", async () => (await import("../faceFeatures")).faceFeatures()],
  ["wardrobe", async () => (await import("../wardrobeFeatures")).wardrobeFeatures()],
  ["dressing", async () => (await import("../dressingFeatures")).dressingFeatures()],
  ["ritual",async () => (await import("../ritualFeatures")).ritualFeatures()],
  ["habit",async () => (await import("../habitFeatures")).habitFeatures()],
];
