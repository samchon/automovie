import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/**
 * The leg's path origin: the hip joint centre, the femur's frame origin at the person's chain and pose.
 *
 * @evidence contracts/development/implementation.md#principled-implementation ISB's femur origin is the hip centre (Wu et al. 2002, 4.4), a bone datum.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One frame read.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No tissue ratio enters; an absent femur frame is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure read coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the frame's own origin.
 */
export function humanF1DatumsLegOrigin(frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>): AutoMovieVector3Tuple {
  const femur: IAutoMovieHumanSegmentFrame | undefined = frames.get("femur");
  if (femur === undefined) throw new Error("the leg's path origin needs the femur's frame");
  return femur.origin;
}
