import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionBearing } from "../../../primitives/act/IAutoMovieMotionBearing";

/** Heels and toes of a person keep the places on the ground that they have as the act begins. */
export function feetStay(person: string): readonly IAutoMovieMotionBearing[] {
  return ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((end) => ({ type: "stays", end: onPart(person, end), on: onPart("ground", "top") }));
}
