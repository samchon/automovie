import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Facial acts, hands that go to the face, living eyes, breath and conversation. */
export const faceTopicFeatures: readonly MotionTopicFamily[] = [
  ["handToFace", async () => (await import("../handToFaceFeatures")).handToFaceFeatures()],
  ["oralHabit", async () => (await import("../oralHabitFeatures")).oralHabitFeatures()],
  ["oculomotor", async () => (await import("../oculomotorFeatures")).oculomotorFeatures()],
  ["facial", async () => (await import("../facialFeatures")).facialFeatures()],
  ["distress", async () => (await import("../distressFeatures")).distressFeatures()],
  ["layer", async () => (await import("../layerFeatures")).layerFeatures()],
  ["talk", async () => (await import("../talkFeatures")).talkFeatures()],
];
