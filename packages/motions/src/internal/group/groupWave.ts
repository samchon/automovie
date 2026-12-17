import type { IAutoMovieMotionHumanGroup } from "@automovie/interface";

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
  return Array.from(
    { length: ensemble.count },
    (_: unknown, member: number): IAutoMovieMotionHumanGroup.IRaised => ({
      member,
      passing: {
        type: "passing",
        at: { type: "root", entity: `${ensemble.id}.${member}` },
        from,
        direction,
        time,
        speed,
        width,
      },
    }),
  );
}
