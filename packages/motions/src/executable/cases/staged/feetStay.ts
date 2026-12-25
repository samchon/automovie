import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionBearing } from "../../../primitives/act/IAutoMovieMotionBearing";
import { GROUND_TOP } from "./GROUND_TOP";

/** Heels and toes of a person keep the places on the ground that they have as the act begins. */
export function feetStay(person: string): readonly IAutoMovieMotionBearing[] {
  return ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((end) => ({ type: "stays", end: onPart(person, end), on: GROUND_TOP }));
}
