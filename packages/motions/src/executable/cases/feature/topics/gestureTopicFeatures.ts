import type { MotionTopicFamily } from "../MotionTopicFamily";

/** Gestures, hand shapes and gestures beside speech. */
export const gestureTopicFeatures: readonly MotionTopicFamily[] = [
  ["headGesture", async () => (await import("../headGestureFeatures")).headGestureFeatures()],
  ["coSpeech", async () => (await import("../coSpeechFeatures")).coSpeechFeatures()],
  ["gestureGreeting", async () => (await import("../gestureGreetingFeatures")).gestureGreetingFeatures()],
  ["gestureEmblem", async () => (await import("../gestureEmblemFeatures")).gestureEmblemFeatures()],
  ["gestureApplause", async () => (await import("../gestureApplauseFeatures")).gestureApplauseFeatures()],
  ["gestureFeeling", async () => (await import("../gestureFeelingFeatures")).gestureFeelingFeatures()],
  ["emote", async () => (await import("../emoteFeatures")).emoteFeatures()],
  ["gestureTouch", async () => (await import("../gestureTouchFeatures")).gestureTouchFeatures()],
  ["gestureRestless", async () => (await import("../gestureRestlessFeatures")).gestureRestlessFeatures()],
];
