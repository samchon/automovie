import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/*
 * Contact-window, floor and sample-grid readers for the canonical motion-audit
 * contract.
 */
export namespace AutoMovieMotionHumanAuditMotion {
  /*
   * Random access to the audit lattice including its optional final endpoint.
   */
  export interface IGrid {
    /*
     * Number of sampled instants.
     */
    length: number;
    /*
     * Film second at a zero-based index in this grid.
     */
    at(index: number): number;
  }

  /*
   * Every declared contact window of a person in film seconds: a window's
   * shares are of its action's own duration from the action's start, and the
   * action only holds the body from its entry to its end, so the window is
   * clipped to that span. A window the clip empties is dropped. After their
   * last action a person holds the pose it ended on to the film's end, so a
   * window that holds them at that action's own end goes on holding them to the
   * film's end.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Returns: The windows, in action order.
   */
  export function windows(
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
        if (end >= start)
          out.push({ action: span.name, contact, start, end });
      }
    }
    return out;
  }

  /*
   * Whether a window holds a film second: its start is in it and its end out of
   * it, but a window that reaches the motion's end holds the motion's last
   * second.
   * Parameter motion: The motion.
   * Parameter window: The window.
   * Returns: The reader.
   */
  export function prepareHolds(
    motion: IAutoMovieMotionHumanAuditMotion,
    window: IAutoMovieMotionHumanAuditMotion.IWindow,
  ): (t: number) => boolean {
    const { start, end }: IAutoMovieMotionHumanAuditMotion.IWindow = window;
    return end >= motion.end
      ? (t: number): boolean => start <= t
      : (t: number): boolean => start <= t && t < end;
  }

  /*
   * The floor under a person, read at film seconds from the supports their
   * bearing contacts (a plant, a pivot, a seat, a lying or a borne contact)
   * declare: the height of the ground they bear on (a raised bank, a tread, the
   * lower foot on a slope), the lowest while several bear at once; none while
   * only a prop or a person bears them (a saddle, a seat, a partner), whose
   * surface, not a floor, is under them; between contacts (a jump, a swing),
   * the support the last one ended on. A raised rest one sole point bears on (a
   * declared socket at a declared height: a stirrup's tread, a footrest) holds
   * that point and gives no floor plane. While the motion says water carries
   * the person (`IAutoMovieMotionHumanAuditMotion.water`) only a ground contact
   * gives a floor. With no bearing contact yet, the world plane `y = 0`.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter own: The person's contact windows (`windows`).
   * Returns: The reader: world metres, or `null` where no floor is under the
   * person.
   */
  export function prepareFloors(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    own: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  ): (t: number) => number | null {
    function rest(
      w: IAutoMovieMotionHumanAuditMotion.IWindow,
    ): boolean {
      return (
        w.contact.support.kind === "ground" &&
        w.contact.socket !== undefined &&
        w.contact.support.height !== undefined
      );
    }
    const bearing: IBearing[] = own
      .filter(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
          bears(w.contact.kind) &&
          // A raised rest a sole point bears on (a stirrup's tread, a footrest:
          // a declared socket at a declared height) holds that point, not a
          // plane: the toes of a foot standing on a stirrup by its ball hang
          // past the tread, so the floor stays the ground the person stood on.
          !rest(w),
      )
      .map(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): IBearing =>
          prepareBearing(motion, w),
      );
    const water: ((t: number) => boolean) | undefined =
      motion.water === undefined ? undefined : motion.water(subject);
    return (t: number): number | null => {
      let lowest: number | null = null;
      let borne: boolean = false;
      let last: IBearing | undefined;
      for (const b of bearing) {
        if (b.holds(t)) {
          if (b.ground !== null)
            lowest = Math.min(lowest ?? Infinity, b.ground);
          else borne = true;
        } else if (b.end <= t && (last === undefined || b.end > last.end))
          last = b;
      }
      if (lowest !== null) return lowest;
      if (borne || water?.(t) === true) return null;
      return last === undefined ? 0 : last.ground;
    };
  }

  /*
   * The floor under one foot and its leg, where the person stands on two levels
   * (a tread and the next, the two sides of a step): the lowest of the person's
   * floor (`prepareFloors`), the ground the foot's own bearing contact declares while
   * it bears and, between its contacts, the ground it left and the ground it
   * lands on, the levels its swing travels between; none where the person has
   * none. It is never above the person's floor: a foot leaving a lower tread is
   * read on that tread, and a foot resting on a raised footrest, which declares
   * a height and not a plane, is read no higher than the person's.
   * Parameter motion: The motion.
   * Parameter side: The foot.
   * Parameter own: The person's contact windows (`windows`).
   * Returns: The reader of the floor, given the person's floor at that second
   * (`prepareFloors`): world metres, or `null` where no floor is under the
   * person.
   */
  export function prepareFeet(
    motion: IAutoMovieMotionHumanAuditMotion,
    side: AutoMovieHumanSide,
    own: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  ): (t: number, floor: number | null) => number | null {
    const part: FeetPart = side === "left" ? "leftFoot" : "rightFoot";
    const bearing: IBearing[] = own
      .filter(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
          w.contact.part === part && bears(w.contact.kind),
      )
      .map(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): IBearing =>
          prepareBearing(motion, w),
      );
    return (t: number, floor: number | null): number | null => {
      if (floor === null) return null;
      let last: IBearing | undefined;
      let next: IBearing | undefined;
      for (const b of bearing) {
        if (b.holds(t)) return Math.min(floor, b.ground ?? floor);
        if (b.end <= t && (last === undefined || b.end > last.end)) last = b;
        if (b.start > t && (next === undefined || b.start < next.start))
          next = b;
      }
      return Math.min(floor, last?.ground ?? floor, next?.ground ?? floor);
    };
  }

  /*
   * The film seconds a check samples between two instants: `start`, then every
   * `1 / rate` after it, and `end` itself when the grid does not land on it, so
   * neither end of a window is left unread.
   * Parameter start: Film seconds.
   * Parameter end: Film seconds, at least `start`.
   * Parameter rate: Samples per second, positive.
   * Returns: The instants, ascending.
   * When the rate is not positive or the span is reversed.
   */
  export function grid(start: number, end: number, rate: number): number[] {
    const indexed: IGrid = prepareLattice(start, end, rate);
    const out: number[] = [];
    for (let i: number = 0; i < indexed.length; ++i) out.push(indexed.at(i));
    return out;
  }

  /*
   * Index the same audit grid without visiting any of its samples.
   */
  export function prepareLattice(
    start: number,
    end: number,
    rate: number,
  ): IGrid {
    if (rate <= 0) throw new Error("An audit grid needs a positive rate");
    if (end < start) throw new Error("An audit grid needs from <= to");
    const count: number = Math.floor((end - start) * rate + 1e-9);
    const endsBetweenTicks: boolean =
      start < end &&
      (count === 0 || end - (start + count / rate) > 1e-9);
    const last: number = count + Number(endsBetweenTicks);
    return {
      length: last + 1,
      at: (index: number): number =>
        index === last ? end : start + index / rate,
    };
  }
}

/*
 * A bearing window as the floors read it.
 */
interface IBearing {
  /*
   * Its first film second.
   */
  start: number;

  /*
   * Where it ends, film seconds.
   */
  end: number;

  /*
   * Whether it holds a film second.
   */
  holds: (t: number) => boolean;

  /*
   * The height of the ground it bears on; null for a prop or a person.
   */
  ground: number | null;
}

/*
 * A bearing window as the floors read it.
 */
function prepareBearing(
  motion: IAutoMovieMotionHumanAuditMotion,
  window: IAutoMovieMotionHumanAuditMotion.IWindow,
): IBearing {
  const { support }: IAutoMovieMotionHumanContactWindow = window.contact;
  return {
    start: window.start,
    end: window.end,
    holds: AutoMovieMotionHumanAuditMotion.prepareHolds(motion, window),
    ground: support.kind === "ground" ? (support.height ?? 0) : null,
  };
}

/*
 * The alternatives of `FeetPart`'s site.
 */
type FeetPart = "leftFoot" | "rightFoot";

/*
 * Whether a contact kind bears the body on its support.
 */
function bears(kind: IAutoMovieMotionHumanContactWindow["kind"]): boolean {
  return (
    kind === "plant" ||
    kind === "pivot" ||
    kind === "seat" ||
    kind === "lie" ||
    kind === "bear"
  );
}
