import { meetingStatementsOf } from "./meetingStatementsOf";
import type { meetingsOf } from "./meetingsOf";
import { prepareMeetings } from "./prepareMeetings";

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
