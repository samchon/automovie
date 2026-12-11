import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanInterruptRow,
} from "@automovie/interface";

import { prepareReadHumanTime } from "../../frame-composition/prepareReadHumanTime";
import type { IBefore as IHumanSegmentCutBefore } from "./IBefore";
import type { ICut } from "./ICut";
import type { IEntered as IHumanSegmentCutEntered } from "./IEntered";
import type { IPrevious as IHumanSegmentCutPrevious } from "./IPrevious";
import { matches } from "./matches";

/**
 * The cut entering an action at a second makes of the previous action, or
 * undefined when it makes none (a gap or a natural end).
 */
export function find(
  previous: IHumanSegmentCutPrevious,
  before: IHumanSegmentCutBefore,
  props: IHumanSegmentCutEntered,
): ICut | undefined {
  const { name, start, accepts, family }: IHumanSegmentCutEntered = props;
  // An action aligned to an instant may start while the previous one still
  // runs; that ends the previous one there, which is a cut like any other.
  const into: boolean = start < previous.end - 1e-9;
  if (
    !into &&
    (before.cut === undefined || Math.abs(before.end - start) > 1e-9)
  )
    return undefined;
  const time: number = (into ? start : previous.end) - previous.offset;
  const share: number = time / previous.motion.end;
  // The source's row for this action, then what the entered action accepts
  // from this source, then either side's rule for every action. A row of
  // an action is read under its own name first and its family's after.
  const rows: readonly IAutoMovieMotionHumanInterruptRow[] =
    previous.motion.interrupts[name] ??
    previous.motion.interrupts[family] ??
    accepts[previous.name] ??
    accepts[previous.motion.family ?? previous.name] ??
    previous.motion.interrupts.any ??
    accepts.any ??
    [];
  const events: readonly IAutoMovieMotionEvent[] =
    previous.attempted === true ? [] : previous.motion.events;
  const second: ReturnType<typeof prepareReadHumanTime> =
    prepareReadHumanTime({ ...previous.motion, events });
  const tolerance: number = 1e-9 * previous.motion.end;
  const row: IAutoMovieMotionHumanInterruptRow | undefined = rows.find(
    (r: IAutoMovieMotionHumanInterruptRow): boolean => {
      const a: number = second(r.window.start);
      const b: number = second(r.window.end);
      if (time < a - tolerance || time > b + tolerance) return false;
      const marker: string | undefined =
        r.kind === "phase" ? r.marker : undefined;
      return (
        marker === undefined ||
        events.some(
          (event: IAutoMovieMotionEvent): boolean =>
            Math.abs(event.time - time) <= tolerance && matches(event.name, marker),
        )
      );
    },
  );
  return { share, rows, row };
}
