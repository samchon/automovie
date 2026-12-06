import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanAuditFilmTime } from "./prepareHumanAuditFilmTime";

/** Read the span from zero, reusing the motion for a whole-film window. */
export function prepareHumanVerdictsSpan(
  motion: IAutoMovieMotionHumanAuditMotion,
  start: number,
  end: number,
): IAutoMovieMotionHumanAuditMotion {
  const { duration, absolute }: ReturnType<typeof prepareHumanAuditFilmTime> =
    prepareHumanAuditFilmTime(start, end);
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
