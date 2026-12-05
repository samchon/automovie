import type { IAutoMovieMotionHumanGroup, IAutoMovieMotionHumanEnsemble, IAutoMovieRandom } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { applauseDraw } from "./applauseDraw";
import { clapTimes } from "./clapTimes";

/**
 * Time every member's claps, alone or falling into step.
 */
export function groupApplause(
  props: IAutoMovieMotionHumanGroup.IApplause,
): readonly IAutoMovieMotionHumanGroup.IClaps[] {
  const { ensemble, start, end }: IAutoMovieMotionHumanGroup.IApplause = props;
  const sync: number = AutoMovieMotionHumanRefusal.Bound.within(
    "sync",
    props.sync ?? 0,
    0,
    1,
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "start",
    start,
    -Infinity,
    Infinity,
    "s",
    "both",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "end",
    end,
    start,
    Infinity,
    "s",
    "both",
  );
  const locked: boolean[] = ensemble.members.map(
    (member: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
      sync === 1 ||
      (sync > 0 && applauseDraw(ensemble, member, "join").float(0) < sync),
  );
  const beat: readonly number[] = locked.includes(true)
    ? clapTimes(start, end, 2)
    : [];
  return ensemble.members.map(
    (
      member: IAutoMovieMotionHumanEnsemble.IMember,
      index: number,
    ): IAutoMovieMotionHumanGroup.IClaps => {
      if (locked[index]) return { member: member.index, claps: beat };
      const draw: IAutoMovieRandom = applauseDraw(ensemble, member, "solo");
      // Neda et al., Fig. 3, centre near 4 Hz. The spread is provisional.
      const rate: number = 3.6 + 0.8 * draw.float(0);
      const first: number =
        member.index === 0 ? start : start + draw.float(1) / rate;
      return { member: member.index, claps: clapTimes(first, end, rate) };
    },
  );
}
