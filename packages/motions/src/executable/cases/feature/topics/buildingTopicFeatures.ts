import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Carriage, gaits, ages, idles, lounging and the acts and changes of support of a day. */
export const buildingTopicFeatures: readonly MotionTopicFamily[] = [
  ["ageState", async () => (await import("../ageStateFeatures")).ageStateFeatures()],
  ["idle", async () => (await import("../idleFeatures")).idleFeatures()],
  ["seated", async () => (await import("../seatedFeatures")).seatedFeatures()],
  ["standingTransition", async () => (await import("../standingTransitionFeatures")).standingTransitionFeatures()],
  ["everydayAct", async () => (await import("../everydayActFeatures")).everydayActFeatures()],
  ["walkingStyle", async () => (await import("../walkingStyleFeatures")).walkingStyleFeatures()],
];
