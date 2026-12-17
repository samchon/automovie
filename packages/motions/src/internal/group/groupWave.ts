import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanGroup,
} from "@automovie/interface";

/**
 * Pass a wave over every member's seat, at 12 m/s and 9 m wide when not stated
 * (Farkas, Helbing and Vicsek 2002).
 */
export function groupWave(
  props: IAutoMovieMotionHumanGroup.IWave,
): readonly IAutoMovieMotionHumanGroup.IRaised[] {
  const {
    ensemble,
    from,
    direction,
    time,
    speed = 12,
    width = 9,
  }: IAutoMovieMotionHumanGroup.IWave = props;
  return ensemble.members.map(
    (
      member: IAutoMovieMotionHumanEnsemble.IMember,
    ): IAutoMovieMotionHumanGroup.IRaised => ({
      member: member.index,
      passing: {
        type: "passing",
        at: { type: "root", entity: member.subject },
        from,
        direction,
        time,
        speed,
        width,
      },
    }),
  );
}
