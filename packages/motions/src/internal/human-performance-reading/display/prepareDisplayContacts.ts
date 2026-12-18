import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { Person } from "../Person";
import type { PlacedContact } from "./PlacedContact";
import { placeContactBoundary } from "./placeContactBoundary";

/** Collect the ordinary and group contact windows on the film's clock. */
export function prepareDisplayContacts(
  people: readonly Person[],
  groups: IHumanPerformanceState["groupContacts"],
): PlacedContact[] {
  const actions = people.flatMap(({ performer, segments, overlays }) =>
    [...segments, ...overlays].map((segment) => ({
      subject: performer.subject,
      segment,
    })),
  );
  actions.sort((a, b): number => a.segment.entry - b.segment.entry);
  const placed: PlacedContact[] = [];
  for (const [occurrence, { subject, segment }] of actions.entries()) {
    const events: readonly number[] = segment.motion.contacts.length === 0
      ? []
      : segment.motion.events.map(({ time }): number => segment.offset + time);
    segment.motion.contacts.forEach((contact, index): void => {
      const start: number = Math.max(
        segment.entryTime,
        placeContactBoundary(
          segment.offset + contact.start * segment.motion.end,
          events,
        ),
      );
      const end: number = Math.min(
        segment.end,
        placeContactBoundary(
          segment.offset + contact.end * segment.motion.end,
          events,
        ),
      );
      if (start <= end)
        placed.push({
          subject,
          occurrence,
          index,
          contact,
          start,
          end,
          id: placed.length,
        });
    });
    const prepared = groups?.get(segment)?.contacts;
    if (prepared === undefined) continue;
    let index = segment.motion.contacts.length;
    for (const group of prepared)
      placed.push({
        ...group,
        subject,
        occurrence,
        index: index++,
        id: placed.length,
      });
  }
  return placed;
}
