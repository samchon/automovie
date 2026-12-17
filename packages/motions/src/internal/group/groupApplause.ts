import type { IAutoMovieMotionHumanGroup } from "@automovie/interface";

/** Declare every member's claps, alone or in step with the others. */
export function groupApplause(
  props: IAutoMovieMotionHumanGroup.IApplause,
): readonly IAutoMovieMotionHumanGroup.IClaps[] {
  const { ensemble, start, end, sync = 0 }: IAutoMovieMotionHumanGroup.IApplause =
    props;
  return Array.from(
    { length: ensemble.count },
    (_: unknown, member: number): IAutoMovieMotionHumanGroup.IClaps => ({
      member,
      claps: {
        type: "pulse",
        start,
        end,
        seed: ensemble.seed,
        key: `${ensemble.id}.${member}`,
        // Neda et al., Fig. 3, centre near 4 Hz. The spread is provisional.
        own: { minimum: 3.6, maximum: 4.4 },
        staggered: member !== 0,
        shared: { rate: 2, chance: sync },
      },
    }),
  );
}
