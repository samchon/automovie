import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Carriage, gaits, ages, idles and lounging. */
export const buildingTopicFeatures: readonly MotionTopicFamily[] = [
  ["ageState", async () => (await import("../ageStateFeatures")).ageStateFeatures()],
  ["idle", async () => (await import("../idleFeatures")).idleFeatures()],
  ["walkingStyle", async () => (await import("../walkingStyleFeatures")).walkingStyleFeatures()],
];
