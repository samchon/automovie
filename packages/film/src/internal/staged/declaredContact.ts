import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import { addressText } from "./addressText";
import { isTouch } from "./isTouch";
import type { prepareTouchWindow } from "./prepareTouchWindow";

/**
 * Find the event of the motion that a declared contact speaks of.
 *
 * Only a touch between two of the declared subjects answers. One that a single
 * subject makes with anything else is another contact. Of several in the window
 * the nearest to the declared second counts, at a tie the earlier one, so a grip
 * by several relations is one contact.
 *
 * @param report Tells why a relation of the pair was not reached. Null when none
 *   is at hand.
 * @param subjects The declared subjects with the numbers of their bodies, null for
 *   one that is no body of the staging.
 * @param second The declared second.
 * @param window Seconds in which the contact may fall, both ends included.
 * @returns The event, or the reason why there is none, as sentences.
 */
export function declaredContact(
  motion: Pick<IAutoMovieStagedMotion, "bodies" | "events" | "relations">,
  report: Pick<IAutoMovieStagingReport, "statements"> | null,
  subjects: readonly { readonly id: string; readonly body: number | null }[],
  second: number,
  window: IAutoMovieMotionInterval,
  touches?: ReturnType<typeof prepareTouchWindow>,
): IAutoMovieStagedEvent | string {
  const unknown: readonly string[] = subjects.filter(({ body }): boolean => body === null).map(
    ({ id }): string => id,
  );
  if (unknown.length)
    return `No body of the staging is called ${unknown.join(" or ")}, so a contact with it cannot be tested. ` +
      "Declare it as a body, at rest if nothing moves it.";
  const declared: ReadonlySet<number> = new Set(
    subjects.map(({ body }): number => body!),
  );
  function joins(bodies: Iterable<number>): boolean {
    let first: number | undefined;
    for (const body of bodies) {
      if (!declared.has(body)) continue;
      if (first === undefined) first = body;
      else if (first !== body) return true;
    }
    return false;
  }
  function nearest(inside: boolean): IAutoMovieStagedEvent | null {
    let best: IAutoMovieStagedEvent | null = null;
    const candidates = touches ? touches(inside ? window : undefined) : motion.events;
    for (const event of candidates) {
      if (inside && !(event.second >= window.start && event.second <= window.end)) continue;
      if ((!touches && !isTouch(event)) || !joins(event.bodies)) continue;
      if (!best || Math.abs(event.second - second) < Math.abs(best.second - second))
        best = event;
    }
    return best;
  }
  const found: IAutoMovieStagedEvent | null = nearest(true);
  if (found) return found;

  const pair: string = subjects.map(({ id }): string => id).join(" and ");
  const other: IAutoMovieStagedEvent | null = nearest(false);
  const missed: string[] = [];
  const asked: ReadonlySet<string> = new Set(motion.relations.filter((
    { a, b },
  ): boolean => joins([...owners(a), ...owners(b)]))
    .map(({ statement }): string => JSON.stringify([statement.path, statement.passes])));
  for (const { statement, answers } of report?.statements ?? [])
    for (const { outcome } of asked.has(JSON.stringify([statement.path, statement.passes])) ? answers : [])
      if (outcome.type !== "met")
        missed.push(`${addressText(statement)} was answered with ${outcome.type}${
          outcome.type === "nearest" ? `, ${outcome.remains.value} ${outcome.remains.unit} short` : ""}`);
  return `${other ? `The nearest contact of ${pair} is at ${other.second} s, outside ${window.start} to ${window.end} s.` :
    `The motion has no contact of ${pair}.`}${missed.length ? ` ${[...new Set(missed)].join(". ")}.` : ""}`;
}

/** The bodies that a frame is placed by. The world is none of them. */
function owners(frame: IAutoMovieResolvedFrame): readonly number[] {
  return frame.type === "derived"
    ? [...frame.bodies, ...frame.of.flatMap(owners)]
    : [frame.body];
}
