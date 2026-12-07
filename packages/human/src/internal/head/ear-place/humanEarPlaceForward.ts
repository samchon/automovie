import type {
  IAutoMovieHumanEarPlace,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_EAR_PLACE_FORWARD } from "./HUMAN_EAR_PLACE_FORWARD";

/**
 * The ear's fore-aft place at the tragion's height.
 *
 * @param head The head's measures, for its length.
 * @returns The rim's front and centre forward of the skull's centre, mm (negative behind it).
 *
 * @evidence contracts/common.md#principled-implementation Scales the retained dimensionless rim-point estimates by supplied head length, preserving their reference-defined origin rather than deriving a new clinical landmark.
 * @evidence contracts/common.md#clear-and-simple-design One two-field conversion reads FORWARD directly; the helper has no current production caller.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Adds no fit, hidden adjustment or assertion that a builder's distinct origin is identical.
 * @evidence contracts/common.md#meaningful-documentation Names the rim points, signed direction, millimetres, source datum and inactive helper status.
 * @evidence contracts/performance.md#efficient-algorithms Two multiplications and one fixed-size result allocation take constant time and space.
 * @evidence contracts/performance.md#reuse-equivalent-work Reads the one fixed FORWARD record; this currently unused conversion retains no input-dependent result cache.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a fresh caller-owned two-number object; the helper retains neither it nor the head input.
 */
export function humanEarPlaceForward(
  head: IAutoMovieHumanHeadIdentity,
): IAutoMovieHumanEarPlace.IForwardResult {
  return {
    front: HUMAN_EAR_PLACE_FORWARD.front * head.length,
    centre: HUMAN_EAR_PLACE_FORWARD.centre * head.length,
  };
}
