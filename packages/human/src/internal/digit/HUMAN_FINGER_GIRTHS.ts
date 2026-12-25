import type { IAutoMovieHumanFingerGirths } from "@automovie/interface";

/** The field that states the person's own girth of each finger, by the name of its skin. */
export const HUMAN_FINGER_GIRTHS: Readonly<Record<string, keyof IAutoMovieHumanFingerGirths>> = {
  thumb: "thumbGirth",
  index: "indexFingerGirth",
  middle: "middleFingerGirth",
  ring: "ringFingerGirth",
  pinky: "littleFingerGirth",
};
