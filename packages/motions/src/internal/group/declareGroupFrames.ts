import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionSpacing,
} from "@automovie/interface";

/** Give each member, in member order, their own way in one shared movement. */
export function declareGroupFrames(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  spacing: IAutoMovieMotionSpacing,
): readonly IAutoMovieMotionHumanFormationMember[] {
  const group: IAutoMovieMotionMovementGroup = { type: "group", spacing };
  return ensemble.members.map(
    ({
      subject,
    }: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieMotionHumanFormationMember => ({
      kind: "member",
      group,
      subject,
    }),
  );
}
