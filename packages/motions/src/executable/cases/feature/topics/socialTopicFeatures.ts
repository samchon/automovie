import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Company, shared work, grooming, beds and medical care. */
export const socialTopicFeatures: readonly MotionTopicFamily[] = [
  ["grooming", async () => (await import("../groomingFeatures")).groomingFeatures()],
];
