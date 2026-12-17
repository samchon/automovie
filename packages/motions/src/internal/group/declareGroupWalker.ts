import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionSpacingWalker,
} from "@automovie/interface";

/** State a member as one who travels on foot from their place. */
export function declareGroupWalker(
  member: IAutoMovieMotionHumanEnsemble.IMember,
): IAutoMovieMotionSpacingWalker {
  return {
    subject: member.subject,
    proficiency: member.proficiency,
    attributes: member.attributes,
  };
}
