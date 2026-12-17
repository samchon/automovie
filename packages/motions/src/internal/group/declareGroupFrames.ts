import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionSpacing,
  IAutoMovieMotionSpacingWalker,
} from "@automovie/interface";

import { declareGroupWalker } from "./declareGroupWalker";

/** Give each member, in member order, their own way in one shared movement. */
export function declareGroupFrames(
  ensemble: IAutoMovieMotionHumanEnsemble.IInput,
  spacing: IAutoMovieMotionSpacing,
): readonly IAutoMovieMotionHumanFormationMember[] {
  const group: IAutoMovieMotionMovementGroup = { type: "group", spacing };
  return declareGroupWalker(ensemble).map(
    ({
      subject,
    }: IAutoMovieMotionSpacingWalker): IAutoMovieMotionHumanFormationMember => ({
      kind: "member",
      group,
      subject,
    }),
  );
}
