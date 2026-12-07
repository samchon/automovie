import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { station as humanEnsembleStation } from "../ensemble/human-ensemble/station";
import { count as humanFormationCount } from "../ensemble/human-formation/count";

/**
 * Read a member's moving place in a formation, for `station` of
 * `AutoMovieMotionHumanBase.travel`.
 */
export function groupStation(
  props: IAutoMovieMotionHumanGroup.IStationProps,
): IAutoMovieMotionHumanFormation.IStation {
  const { ensemble, member, end } = props;
  const formation: IAutoMovieMotionHumanFormation | undefined =
    props.formation ?? ensemble.input.formation;
  if (formation === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "formation",
      value: formation,
      reason: "the member has no formation to keep",
      fix: "give a formation or create a group with one",
    });
  if (
    ensemble.members[member.index]?.subject !== member.subject ||
    member.index >= humanFormationCount(formation)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "member",
      value: member.subject,
      reason: "the member has no slot in this group's formation",
      fix: "give a group member and a formation with its slot",
    });
  return humanEnsembleStation(ensemble, member, formation, end);
}
