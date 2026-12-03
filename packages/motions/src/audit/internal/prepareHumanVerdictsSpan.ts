import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A motion's span from `start` to `end` as a motion of its own: its seconds
 * start at `start`, and its actions' spans are moved by as much
 * (`AutoMovieMotionHumanVerdicts`).
 * Parameter motion: The motion, in film seconds.
 * Parameter start: The span's first film second.
 * Parameter end: The span's end, film seconds, at or after `start`.
 * Returns: The motion itself for its whole film, otherwise a motion of `end -
 * start` seconds that reads `motion` at `start` plus its own seconds.
 */
export function prepareHumanVerdictsSpan(
  motion: IAutoMovieMotionHumanAuditMotion,
  start: number,
  end: number,
): IAutoMovieMotionHumanAuditMotion {
  const duration: number = end - start;
  function absolute(t: number): number {
    return t === duration ? end : start + t;
  }
  return start === 0 && end === motion.end
    ? motion
    : {
        end: duration,
        bones: (
          subject: string,
        ): ReturnType<IAutoMovieMotionHumanAuditMotion["bones"]> => {
          const read: ReturnType<IAutoMovieMotionHumanAuditMotion["bones"]> =
            motion.bones(subject);
          return (t: number): ReturnType<typeof read> => read(absolute(t));
        },
        ...(motion.support === undefined
          ? {}
          : {
              support: (
                support: IAutoMovieMotionHumanContactWindow.ISupport,
              ): ((t: number) => IAutoMovieRigidTransform) => {
                const read: (t: number) => IAutoMovieRigidTransform =
                  motion.support!(support);
                return (t: number): IAutoMovieRigidTransform =>
                  read(absolute(t));
              },
            }),
        ...(motion.water === undefined
          ? {}
          : {
              water: (subject: string): ((t: number) => boolean) => {
                const read: (t: number) => boolean = motion.water!(subject);
                return (t: number): boolean => read(absolute(t));
              },
            }),
        segments: (subject: string): IAutoMovieMotionHumanAuditMotion.ISpan[] =>
          motion.segments(subject).map(
            (
              span: IAutoMovieMotionHumanAuditMotion.ISpan,
            ): IAutoMovieMotionHumanAuditMotion.ISpan => ({
              ...span,
              offset: span.offset - start,
              entryTime: span.entryTime - start,
              end: span.end - start,
            }),
          ),
      };
}
