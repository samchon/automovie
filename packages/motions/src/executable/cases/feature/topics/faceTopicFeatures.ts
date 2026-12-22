import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Facial acts, living eyes, breath and conversation. */
export const faceTopicFeatures: readonly MotionTopicFamily[] = [
  ["oralHabit", async () => (await import("../oralHabitFeatures")).oralHabitFeatures()],
];
