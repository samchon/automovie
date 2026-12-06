import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanLimbView } from "./IHumanLimbView";

/**
 * A fit's result written back into the whole pose.
 *
 * The fit returns its source's joints with the records it solved: the chain's
 * old records dropped and the solved ones appended, and the toes' record
 * replaced where it stood. The same is done to the whole pose: a record the
 * fit kept stays the caller's own object in its place, a dropped one leaves,
 * a replaced one is replaced in its place and the appended ones are appended,
 * so the whole pose's joints are in the order the fit would have given them
 * had it been run on every joint.
 * Parameter replaced: The bone whose records the fit replaces where they stand
 * rather than appending, in the fit's naming; null when it has none.
 * Parameter back: Takes a record the fit made back to the whole pose's naming.
 * Returns: The reader, at the whole pose before the fit, its reduced pose
 * (`prepareHumanLimbView`), the joints the fit was run on (the reduced pose's
 * own, or their images record for record) and the joints the fit returned, of
 * the whole pose with the fit's records; the whole pose itself when the fit
 * returned its source's joints.
 */
export function prepareMergeHumanLimbView(
  replaced: AutoMovieHumanoidBone | null,
  back: (joint: IAutoMovieJointPose) => IAutoMovieJointPose,
): (
  full: IAutoMoviePose,
  view: IHumanLimbView,
  source: readonly IAutoMovieJointPose[],
  result: readonly IAutoMovieJointPose[],
) => IAutoMoviePose {
  return (
    full: IAutoMoviePose,
    view: IHumanLimbView,
    source: readonly IAutoMovieJointPose[],
    result: readonly IAutoMovieJointPose[],
  ): IAutoMoviePose => {
    if (result === source) return full;

  // The whole pose's records in order: one outside the reduced pose stays,
  // one inside it stays, is replaced or leaves as the fit decided. The fit
  // returns the records it kept and the one it replaced in the source's own
  // order, then the records it appended, so the result is read once, in step
  // with the source: the record it stands at is the source's own (kept), the
  // replaced bone's new one (replaced) or another's (the source's record left).
    const joints: IAutoMovieJointPose[] = [];
    let next: number = 0;
    let there: number = 0;
    full.joints.forEach((joint: IAutoMovieJointPose, index: number): void => {
    if (view.at[next] !== index) {
      joints.push(joint);
      return;
    }
    const mine: IAutoMovieJointPose = source[next++]!;
    const fitted: IAutoMovieJointPose | undefined = result[there];
    if (fitted === mine) {
      joints.push(joint);
      ++there;
    } else if (
      mine.bone === replaced &&
      fitted !== undefined &&
      fitted.bone === replaced
    ) {
      joints.push(back(fitted));
      ++there;
    }
  });
    for (; there < result.length; ++there) {
      const appended: IAutoMovieJointPose = result[there]!;
      if (appended.bone !== replaced) joints.push(back(appended));
    }
    return { ...full, joints };
  };
}
