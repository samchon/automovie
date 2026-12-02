import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuditTiming,
} from "@automovie/interface";

/*
 * Whether what an action declares about its own time is coherent, and whether
 * its named instants fall where its contract says: in a stated order, and at
 * the same film second as a partner's.
 *
 * Everything that reads a plan trusts its declarations: an author cuts at an
 * event, a reaction aligns to one, the foot audit reads the plant windows. A
 * plan whose event lies outside its action, whose two events share a name,
 * whose window ends before it starts, whose decisive instant is none of its
 * events or whose feint lies after its end misleads all of them without any
 * pose looking wrong. `faults` reads those
 * declarations against what their owners document; `order` and `shared` read
 * the named instants a law's contract speaks of.
 */
export namespace AutoMovieMotionHumanAuditTiming {
  /*
   * Every incoherent declaration of a person's placed actions.
   * Parameter spans: The person's actions, in film order.
   * Returns: One line per fault, `<index> <action>: <what>`; empty when all
   * cohere.
   */
  export function faults(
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
          if (event.ratio < 0 || event.ratio > 1)
            out.push(`${whose}: event ${event.name} at share ${event.ratio}`);
          if (names.includes(event.name)) out.push(`${whose}: event ${event.name} twice`);
          if (!names.includes(event.name)) names.push(event.name);
        }
        for (const c of span.plan.contacts)
          if (c.start < 0 || c.start > c.end || c.end > 1)
            out.push(`${whose}: ${c.kind} of ${c.part} from ${c.start} to ${c.end}`);
        // The contact is one of the events, whose shares are read above.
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

  /*
   * The film second of an action's named event.
   * Parameter span: The action.
   * Parameter event: The event's name.
   * Returns: Film seconds.
   * When the action declares no such event.
   */
  export function instant(
    span: IAutoMovieMotionHumanAuditTiming.ISpan,
    event: string,
  ): number {
    const found: IAutoMovieMotionEvent | undefined = span.plan.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === event,
    );
    if (found === undefined)
      throw new Error(
        `${span.name} declares no event ${event}; it declares ${span.plan.events.map((e: IAutoMovieMotionEvent): string => e.name).join(", ") || "none"}`,
      );
    return span.offset + found.ratio * span.plan.end;
  }

  /*
   * Whether an action's named events come in a stated order.
   * Parameter span: The action.
   * Parameter events: The names, in the order the contract states.
   * Returns: One line per event that is missing or comes before the one stated
   * before it; empty when the order holds. Two events at the same instant are
   * in order.
   */
  export function order(
    span: IAutoMovieMotionHumanAuditTiming.ISpan,
    events: readonly string[],
  ): string[] {
    const out: string[] = [];
    let last: IAutoMovieMotionEvent | undefined;
    for (const name of events) {
      const found: IAutoMovieMotionEvent | undefined = span.plan.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === name,
      );
      if (found === undefined) {
        out.push(`${span.name}: no event ${name}`);
        continue;
      }
      if (last !== undefined && found.ratio < last.ratio)
        out.push(
          `${span.name}: ${name} at share ${found.ratio} before ${last.name} at ${last.ratio}`,
        );
      last = found;
    }
    return out;
  }

  /*
   * How far apart two actions put an instant they share: a handshake's clasp, a
   * hand-over's release and its receipt, a strike's impact and the reaction's.
   * Parameter a: One action.
   * Parameter first: Its event.
   * Parameter b: The partner's action.
   * Parameter second: The partner's event.
   * Returns: The absolute difference of the two film seconds.
   * When either action declares no such event.
   */
  export function shared(
    a: IAutoMovieMotionHumanAuditTiming.ISpan,
    first: string,
    b: IAutoMovieMotionHumanAuditTiming.ISpan,
    second: string,
  ): number {
    return Math.abs(instant(a, first) - instant(b, second));
  }
}
