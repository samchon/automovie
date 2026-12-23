import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Cooking, dining, housework, animal care and doors. */
export const householdTopicFeatures: readonly MotionTopicFamily[] = [
  ["kitchen", async () => (await import("../kitchenFeatures")).kitchenFeatures()],
  ["dining", async () => (await import("../diningFeatures")).diningFeatures()],
  ["housework", async () => (await import("../houseworkFeatures")).houseworkFeatures()],
  ["access", async () => (await import("../accessFeatures")).accessFeatures()],
  ["rest", async () => (await import("../restFeatures")).restFeatures()],
];
