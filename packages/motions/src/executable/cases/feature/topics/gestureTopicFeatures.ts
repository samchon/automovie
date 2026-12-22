import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Gestures, hand shapes and gestures beside speech. */
export const gestureTopicFeatures: readonly MotionTopicFamily[] = [
  ["headGesture", async () => (await import("../headGestureFeatures")).headGestureFeatures()],
];
