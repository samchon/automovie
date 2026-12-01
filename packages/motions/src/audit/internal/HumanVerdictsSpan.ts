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
  return start === 0 && end === motion.duration
    ? motion
    : {
        duration: end - start,
        bones: (
          subject: string,
          t: number,
        ): ReturnType<IAutoMovieMotionHumanAuditMotion["bones"]> =>
          motion.bones(subject, start + t),
        ...(motion.support === undefined
          ? {}
          : {
              support: (
                support: IAutoMovieMotionHumanContactWindow.ISupport,
                t: number,
              ): IAutoMovieRigidTransform =>
                motion.support!(support, start + t),
            }),
        ...(motion.water === undefined
          ? {}
          : {
              water: (subject: string, t: number): boolean =>
                motion.water!(subject, start + t),
            }),
        segments: (subject: string): IAutoMovieMotionHumanAuditMotion.ISpan[] =>
          motion.segments(subject).map(
            (
              span: IAutoMovieMotionHumanAuditMotion.ISpan,
            ): IAutoMovieMotionHumanAuditMotion.ISpan => ({
              ...span,
              start: span.start - start,
              entryTime: span.entryTime - start,
              end: span.end - start,
            }),
          ),
      };
}
