import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import type { GestureHands } from "./GestureHands";

/** The hands each gesture kind moves. */
export const GESTURE_STROKE_HANDS: Readonly<
  Record<IAutoMovieMotionHumanGestureStroke.Kind, GestureHands>
> = {
  wave: "one",
  raiseHand: "one",
  cheer: "both",
  fistPump: "one",
  stopPalm: "one",
  point: "one",
  palmsUp: "both",
  beckon: "one",
  clap: "both",
  rubHands: "both",
  palmsTogether: "both",
  thumbsDown: "one",
  touchFace: "one",
  pushGlasses: "one",
  scratchHead: "one",
  shrug: "both",
  nod: "none",
  shakeHead: "none",
  bow: "none",
  chinLift: "none",
  squareShoulders: "none",
  slump: "none",
};
