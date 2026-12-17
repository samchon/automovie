import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanGroup,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Name the slot a member keeps in a formation, and how closely. */
export function groupStation(
  props: IAutoMovieMotionHumanGroup.IStationProps,
): IAutoMovieResult<
  IAutoMovieMotionHumanFormation.IStation,
  IAutoMovieMotionError,
  null
> {
  const { ensemble, member, end }: IAutoMovieMotionHumanGroup.IStationProps =
    props;
  const formation: IAutoMovieMotionHumanFormation | undefined =
    props.formation ?? ensemble.input.formation;
  if (formation === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "formation",
      value: formation,
      reason: "the member has no formation to keep",
      fix: "give a formation or create a group with one",
    });
  return {
    success: true,
    value: {
      formation,
      slot: member.index,
      ...(end === undefined ? {} : { end }),
      dress: {
        bound: {
          type: "range",
          range: {
            key: "formation.dress",
            novice: 0.08,
            elite: 0.04,
            unit: "m",
            axis: "timing",
            source: {
              type: "provisional",
              missing:
                "how far a member drifts from their slot by drill; about the 4 cm dressing of a formed line stands in",
            },
          },
        },
      },
    },
  };
}
