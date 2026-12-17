import type {
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

import { declareGroupFrames } from "./declareGroupFrames";
import { declareGroupPace } from "./declareGroupPace";
import { declareGroupWalker } from "./declareGroupWalker";

/** Send the head to the exit and every other member to the place ahead. */
export function groupQueue(
  props: IAutoMovieMotionHumanGroup.IQueue,
): readonly IAutoMovieMotionHumanFormationMember[] {
  const { ensemble, exit, time, delay }: IAutoMovieMotionHumanGroup.IQueue =
    props;
  return declareGroupFrames(ensemble, {
    type: "advancing",
    members: ensemble.members.map(declareGroupWalker),
    exit,
    pace: declareGroupPace(ensemble, "walk"),
    start: time,
    ...(delay === undefined ? {} : { delay }),
  });
}
