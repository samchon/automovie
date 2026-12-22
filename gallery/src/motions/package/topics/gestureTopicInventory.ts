import { AutoMovieMotionHumanGestureTemplates as Gesture } from "@automovie/motions";

import { bindMotionTemplate } from "../bindMotionTemplate";
import type { MotionInventory } from "../MotionInventory";

/** Gestures, hand shapes and gestures beside speech. */
export const gestureTopicInventory = {
  names: {
    AutoMovieMotionHumanGestureTemplates: {
      nod: "nod",
      shakeHead: "shakeHead",
      chinLift: "chinLift",
    },
  },
  presets: [
    bindMotionTemplate("upperGesture", "nodQuickAcknowledge", Gesture.nod, "AutoMovieMotionHumanGestureTemplates.nod", Gesture.NODS.quickAcknowledge),
    bindMotionTemplate("upperGesture", "nodAffirmative", Gesture.nod, "AutoMovieMotionHumanGestureTemplates.nod", Gesture.NODS.affirmative),
    bindMotionTemplate("upperGesture", "nodSlowThoughtful", Gesture.nod, "AutoMovieMotionHumanGestureTemplates.nod", Gesture.NODS.slowThoughtful),
    bindMotionTemplate("upperGesture", "nodEmphatic", Gesture.nod, "AutoMovieMotionHumanGestureTemplates.nod", Gesture.NODS.emphatic),
    bindMotionTemplate("upperGesture", "shakeHeadPlain", Gesture.shakeHead, "AutoMovieMotionHumanGestureTemplates.shakeHead", Gesture.HEAD_SHAKES.plain),
    bindMotionTemplate("upperGesture", "shakeHeadFirm", Gesture.shakeHead, "AutoMovieMotionHumanGestureTemplates.shakeHead", Gesture.HEAD_SHAKES.firm),
    bindMotionTemplate("upperGesture", "shakeHeadDisbelief", Gesture.shakeHead, "AutoMovieMotionHumanGestureTemplates.shakeHead", Gesture.HEAD_SHAKES.disbelief),
    bindMotionTemplate("upperGesture", "chinLiftGreeting", Gesture.chinLift, "AutoMovieMotionHumanGestureTemplates.chinLift", Gesture.CHIN_LIFTS.greeting),
  ],
} as const satisfies MotionInventory.ITopic;
