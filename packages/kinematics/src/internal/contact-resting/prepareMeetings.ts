import { activeMeetings, meetingStatementsOf } from "./activeMeetings";
import type { meetingsOf } from "./meetingsOf";

/** Read the ordered meeting laws of successive links at a fixed second. */
export function prepareMeetings(
  timed: Parameters<typeof meetingsOf>[0],
  second: number,
  asked: number | null = null,
  statements?: Int32Array,
): (part: Parameters<typeof meetingsOf>[2]) => ReturnType<typeof meetingsOf> {
  type Meeting = ReturnType<typeof meetingsOf>[number];
  const byBody = new Map<number, Map<number, Meeting[]>>();
  for (const { statement, law, sides } of activeMeetings(timed, second, asked, statements)) {
    for (const [index, side] of sides.entries()) {
      const meeting = { statement, law, isSecond: index === 1, others: sides[1 - index]! };
      for (const { body, link } of side) {
        let links = byBody.get(body);
        if (!links) byBody.set(body, links = new Map());
        const list = links.get(link);
        if (!list) links.set(link, [meeting]);
        // The first side wins where both sets name the same link.
        else if (list.at(-1)!.statement !== statement) list.push(meeting);
      }
    }
  }
  return ({ body, link }) => byBody.get(body)?.get(link) ?? [];
}

/** Share link expansion only for the same schedule, instant and selection of laws. */
export function prepareMeetingReader(
  timed: Parameters<typeof meetingsOf>[0],
): (second: number, asked?: number | null) => ReturnType<typeof prepareMeetings> {
  let statements: Int32Array | undefined;
  const readers = new Map<string, ReturnType<typeof prepareMeetings>>();
  return (second, asked = null) => {
    const key = `${Object.is(second, -0) ? "-0" : second}/${asked}`;
    const prior = readers.get(key);
    if (prior) return prior;
    if (asked === null) statements ??= meetingStatementsOf(timed.staging);
    const read = prepareMeetings(timed, second, asked, statements);
    readers.set(key, read);
    return read;
  };
}
