import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import type { IGestureStroke } from "./IGestureStroke";

/**
 * Each gesture's repetitions and the seconds of one.
 *
 * Free applause runs near 4 Hz (Neda et al. 2000, Nature 403:849, Fig. 1). A
 * standing bow stays 0.95 s at its deepest (Kawabata et al. 2009, ISBS 27,
 * Table 2). The other lengths are provisional. `fistPump` takes its count from
 * the scene.
 */
export const GESTURE_STROKES: Readonly<
  Record<IAutoMovieMotionHumanGestureStroke.Kind, IGestureStroke>
> = {
  wave: { count: 3, seconds: 0.4 },
  raiseHand: { count: 1, seconds: 0.5 },
  cheer: { count: 2, seconds: 0.5 },
  fistPump: { count: 1, seconds: 0.5 },
  stopPalm: { count: 1, seconds: 0.35 },
  point: { count: 1, seconds: 0.5 },
  palmsUp: { count: 1, seconds: 0.6 },
  beckon: { count: 2, seconds: 0.6 },
  clap: { count: 4, seconds: 0.25 },
  rubHands: { count: 3, seconds: 0.35 },
  palmsTogether: { count: 1, seconds: 0.8 },
  thumbsDown: { count: 1, seconds: 0.8 },
  touchFace: { count: 1, seconds: 0.8 },
  pushGlasses: { count: 1, seconds: 0.3 },
  scratchHead: { count: 4, seconds: 0.25 },
  shrug: { count: 1, seconds: 0.7 },
  nod: { count: 2, seconds: 0.5 },
  shakeHead: { count: 3, seconds: 0.45 },
  bow: { count: 1, seconds: 0.95 },
  chinLift: { count: 1, seconds: 0.8 },
  squareShoulders: { count: 1, seconds: 0.8 },
  slump: { count: 1, seconds: 0.8 },
};
