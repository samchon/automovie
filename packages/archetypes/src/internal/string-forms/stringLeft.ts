import type { IObjectPart } from "../object-parts/IObjectPart";

/**
 * The share of an open string that still sounds when it is stopped so many semitones higher: each
 * octave of twelve halves it.
 */
export function stringLeft(semitones: number): IObjectPart.Measure {
  return { operator: "^", left: 2, right: -semitones / 12 };
}
