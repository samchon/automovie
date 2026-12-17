import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

/** Declare every member's claps, alone or in step with the others. */
export function groupApplause(
  props: IAutoMovieMotionHumanGroup.IApplause,
): readonly IAutoMovieMotionHumanGroup.IClaps[] {
  const { ensemble, start, end, sync = 0 }: IAutoMovieMotionHumanGroup.IApplause =
    props;
  return ensemble.members.map(
    (
      member: IAutoMovieMotionHumanEnsemble.IMember,
    ): IAutoMovieMotionHumanGroup.IClaps => ({
      member: member.index,
      claps: {
        type: "pulse",
        start,
        end,
        seed: ensemble.input.seed,
        key: member.subject,
        // Neda et al., Fig. 3, centre near 4 Hz. The spread is provisional.
        own: { minimum: 3.6, maximum: 4.4 },
        staggered: member.index !== 0,
        shared: { rate: 2, chance: sync },
      },
    }),
  );
}
