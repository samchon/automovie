import type { PlacedContact } from "./PlacedContact";

interface IContactBoundary {
  readonly type: "start" | "end";
  readonly time: number;
  readonly id: number;
  readonly order: number;
}

/** Order contact boundaries by time and close old windows before opening new ones. */
export function prepareDisplayEvents(
  windows: readonly PlacedContact[],
): IContactBoundary[] {
  const sorted = windows.flatMap(({ start, end, id }) => [
    { type: "start" as const, time: start, group: 1, id },
    { type: "end" as const, time: end, group: start === end ? 1 : 0, id },
  ]);
  sorted.sort((a, b): number =>
    a.time < b.time
      ? -1
      : a.time > b.time
        ? 1
        : a.group - b.group || a.id - b.id,
  );
  return sorted.map(
    ({ type, time, id }, order): IContactBoundary => ({
      type,
      time,
      id,
      order,
    }),
  );
}
