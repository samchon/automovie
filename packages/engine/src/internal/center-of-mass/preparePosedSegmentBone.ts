import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/*
 * Prepare the posed bone a segment rides on, by its bone's index; a missing bone
 * throws.
 */
export function preparePosedSegmentBone(
  segment: IAutoMovieResolveCenterOfMass.ISegment,
  index: number,
): (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBone {
  return (bones: IAutoMovieResolvedBones): IAutoMovieResolvedBone => {
    const bone: IAutoMovieResolvedBone | undefined = bones[index];
    if (bone === undefined)
      throw new Error(`The momentum needs the posed bone ${segment.bone}`);
    return bone;
  };
}
