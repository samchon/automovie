import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Carriage, gaits, ages, idles and lounging. */
export const buildingTopicFeatures: readonly MotionTopicFamily[] = [
  ["walkingStyle", async () => (await import("../walkingStyleFeatures")).walkingStyleFeatures()],
];
