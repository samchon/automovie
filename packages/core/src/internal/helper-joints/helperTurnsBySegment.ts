import type { IAutoMovieHelperBone } from "@automovie/interface";

/** Whether a helper turns by its share of a limb segment's twist. */
export function helperTurnsBySegment(helper: IAutoMovieHelperBone): boolean {
  return helper.segmentTwist !== undefined && helper.segmentTwist !== null;
}
