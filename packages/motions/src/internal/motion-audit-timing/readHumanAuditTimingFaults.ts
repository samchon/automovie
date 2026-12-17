import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";

/** Report invalid events and contact windows in placed-action order. */
export function readHumanAuditTimingFaults(
  spans: readonly IAutoMovieMotionHumanAuditTiming.ISpan[],
): string[] {
  const out: string[] = [];
  const eps: number = 1e-9;
  spans.forEach(
    (span: IAutoMovieMotionHumanAuditTiming.ISpan, index: number): void => {
      const whose: string = `${index} ${span.name}`;
      const D: number = span.plan.end;
      if (D <= 0) out.push(`${whose}: duration ${D}`);
      if (span.offset > span.entryTime + eps)
        out.push(`${whose}: entered at ${span.entryTime} before its start ${span.offset}`);
      if (span.entryTime > span.end + eps)
        out.push(`${whose}: ends at ${span.end} before its entry ${span.entryTime}`);
      if (span.end > span.offset + D + eps)
        out.push(`${whose}: ends at ${span.end}, after its plan's ${span.offset + D}`);
      const previous: IAutoMovieMotionHumanAuditTiming.ISpan | undefined =
        spans[index - 1];
      if (previous !== undefined && previous.end > span.entryTime + eps)
        out.push(`${whose}: entered at ${span.entryTime} before ${previous.name} ends`);
      const names: string[] = [];
      for (const event of span.plan.events) {
        if (event.time < 0 || event.time > D)
          out.push(`${whose}: event ${event.name} at ${event.time} s`);
        if (names.includes(event.name))
          out.push(`${whose}: event ${event.name} twice`);
        if (!names.includes(event.name)) names.push(event.name);
      }
      for (const c of span.plan.contacts)
        if (c.start < 0 || c.start > c.end || c.end > 1)
          out.push(`${whose}: ${c.kind} of ${c.part} from ${c.start} to ${c.end}`);
      // The contact is one of the events, whose times are read above.
      if (
        span.plan.contact !== undefined &&
        !names.includes(span.plan.contact)
      )
        out.push(`${whose}: contact ${span.plan.contact} is none of its events`);
      const feigned: number | undefined = span.plan.feigned;
      if (feigned !== undefined && (feigned < 0 || feigned > D + eps))
        out.push(`${whose}: feigned at ${feigned} s of ${D}`);
      if (span.plan.contact !== undefined && span.plan.feigned !== undefined)
        out.push(`${whose}: both a contact and a feigned contact`);
    },
  );
  return out;
}
