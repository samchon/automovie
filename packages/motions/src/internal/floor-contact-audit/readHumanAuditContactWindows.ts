import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

/** Clip contact windows to the played span and extend the last held contact. */
export function readHumanAuditContactWindows(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
): IAutoMovieMotionHumanAuditMotion.IWindow[] {
  const out: IAutoMovieMotionHumanAuditMotion.IWindow[] = [];
  const spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[] =
    motion.segments(subject);
  let final: number = -Infinity;
  for (const span of spans) final = Math.max(final, span.end);
  for (const span of spans) {
    const { end: actionEnd, contacts } = span.plan;
    // The last action, ended at its own end rather than cut.
    const held: boolean =
      span.end >= final - 1e-9 &&
      span.end >= span.offset + actionEnd - 1e-9;
    for (const contact of contacts) {
      const start: number = Math.max(
        span.entryTime,
        span.offset + contact.start * actionEnd,
      );
      const end: number =
        held && contact.end >= 1 - 1e-9
          ? Math.max(span.end, motion.end)
          : Math.min(span.end, span.offset + contact.end * actionEnd);
      if (end >= start) out.push({ action: span.name, contact, start, end });
    }
  }
  return out;
}
