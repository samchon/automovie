import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";

import { resolve as humanSkillResolve } from "../../striking-timing/human-skill/resolve";

/**
 * The skill one family's action is performed with.
 */
export function skill(
  performer: IAutoMovieMotionHumanPerformer,
  family: AutoMovieMotionHumanActionKey,
  base: IAutoMovieMotionHumanSkill,
): IAutoMovieMotionHumanSkill {
  const own: IAutoMovieMotionHumanPerformer["proficiency"] | undefined =
    performer.skills?.[family];
  return own === undefined ? base : humanSkillResolve(own, base.seed);
}
