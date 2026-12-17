import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionSpacingAvoiding,
} from "@automovie/interface";

import { declareGroupFrames } from "./declareGroupFrames";
import { declareGroupPace } from "./declareGroupPace";
import { declareGroupWalker } from "./declareGroupWalker";

/** Send members to their goals around one another and the obstacles. */
export function groupCrowd(
  props: IAutoMovieMotionHumanGroup.ICrowd,
): readonly IAutoMovieMotionHumanFormationMember[] {
  const { ensemble, goals, groups, panic }: IAutoMovieMotionHumanGroup.ICrowd =
    props;
  return declareGroupFrames(ensemble, {
    type: "avoiding",
    members: ensemble.members.map(
      (
        member: IAutoMovieMotionHumanEnsemble.IMember,
      ): IAutoMovieMotionSpacingAvoiding.IMember => ({
        ...declareGroupWalker(member),
        goals: goals[member.index] ?? [],
      }),
    ),
    pace: declareGroupPace(ensemble, props.gait),
    start: props.start,
    end: props.end,
    latency: props.latency ?? "reaction",
    ...(panic === undefined ? {} : { flight: panic }),
    ...(props.obstacles === undefined ? {} : { obstacles: props.obstacles }),
    ...(groups === undefined
      ? {}
      : {
          together: groups.map(
            ({ members }: IAutoMovieMotionHumanEnsemble.IGroup): string[] =>
              members.map(
                (index: number): string => `${ensemble.input.id}.${index}`,
              ),
          ),
        }),
  });
}
