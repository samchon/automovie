import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanManoeuvre,
} from "@automovie/interface";

import { HUMAN_MANOEUVRES } from "../ensemble/HUMAN_MANOEUVRES";
import { declareGroupFrames } from "./declareGroupFrames";
import { declareGroupWalker } from "./declareGroupWalker";

/**
 * Move a group from one formation to another by a drill's rule.
 *
 * Blocks or ranks that step off in turn do so one step apart at 120 a minute
 * (provisional: the drill books give the order, not the interval). On a wheel
 * the outward member steps 33 inches for the ordinary 30 (Rules and Regulations
 * for the Formations and Movements of the Militia of Lower-Canada, c. 1814, after
 * Dundas 1792). A steered re-form takes three times the longest way's walking
 * time (provisional: room to go round).
 */
export function groupManoeuvre(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  props: IAutoMovieMotionHumanManoeuvre,
): readonly IAutoMovieMotionHumanManoeuvre.IPart[] {
  const {
    from,
    to,
    time,
    gait = "march",
    pivot = "left",
  }: IAutoMovieMotionHumanManoeuvre = props;
  const rule: IAutoMovieMotionHumanManoeuvre.IRule =
    typeof props.rule === "string" ? HUMAN_MANOEUVRES[props.rule] : props.rule;
  return declareGroupFrames(ensemble, {
    type: "reforming",
    members: ensemble.members.map(declareGroupWalker),
    from,
    to,
    rule,
    gait,
    start: time,
    interval: 0.5,
    wheel: { pivot, outward: 33, ordinary: 30 },
    room: 3,
    seed: ensemble.input.seed,
  }).map(
    (
      frame: IAutoMovieMotionHumanFormationMember,
      member: number,
    ): IAutoMovieMotionHumanManoeuvre.IPart => ({
      member,
      frame,
      ...(rule.arrive === undefined ? {} : { arrive: rule.arrive }),
    }),
  );
}
