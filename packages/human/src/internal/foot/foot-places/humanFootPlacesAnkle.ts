import { HUMAN_FOOT_PLACES_ANKLE } from "./HUMAN_FOOT_PLACES_ANKLE";

/**
 * Scale the observed body-X ankle ratio by the caller's length.
 * FootInterim uses the result along its rotated axis; that basis transfer
 * and the skin-loop-to-joint transfer are placement assumptions.
 *
 * @param footLength The foot's length, mm.
 * @returns Estimated offset from the heel, mm, in the caller's chosen basis.
 *
 * @evidence contracts/common.md#principled-implementation Multiplies the retained dimensionless body-X ratio by supplied length; a skeletal-joint or rotated-basis interpretation remains a caller assumption.
 * @evidence contracts/common.md#clear-and-simple-design Scales one ratio without pretending to reconstruct the missing two-dimensional frame translation.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No clamp, fitted correction or person branch is present.
 * @evidence contracts/common.md#meaningful-documentation Names the observed datum, millimetres and heel origin.
 * @evidence contracts/performance.md#efficient-algorithms One multiplication has constant time and space.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar conversion has no equivalent cross-request work to share.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Retains no call state and returns one number.
 */
export function humanFootPlacesAnkle(footLength: number): number {
  return HUMAN_FOOT_PLACES_ANKLE * footLength;
}
