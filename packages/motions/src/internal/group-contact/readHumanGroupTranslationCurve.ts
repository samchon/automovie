import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { isHumanGroupCurveConstant } from "./isHumanGroupCurveConstant";
import { refuseHumanGroupContact as refuse } from "./refuseHumanGroupContact";

/** The placed root polynomial is the only moving writer for this member. */
export function readHumanGroupTranslationCurve(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  to: number,
): IAutoMovieMotionHumanPreparedCurve | undefined {
  const { motion } = segment.composed;
  const roots: readonly IAutoMovieMotionHumanPreparedRoot[] =
    motion.tracks.filter((track) => track.type === "root");
  const root: IAutoMovieMotionHumanPreparedRoot | undefined = roots[0];
  if (roots.length <= 1 && (root === undefined || isHumanGroupCurveConstant(root.position)))
    return undefined;
  if (
    roots.length !== 1 ||
    root === undefined ||
    to > segment.offset + segment.motion.end ||
    segment.motion.contacts.length !== 0
  )
    throw refuse(
      axis,
      person.performer.subject,
      "a translating group member needs one unplanted prepared root over its contact span",
    );
  return root.position;
}
