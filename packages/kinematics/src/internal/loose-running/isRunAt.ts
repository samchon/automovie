import type { ITimed } from "../leg-solving/ITimed";

/** Whether a run of loose things moves a body by itself at a second. That run meets whatever comes in its way. */
export function isRunAt(
  { schedule: { seconds }, requests }: Pick<ITimed, "schedule" | "requests">,
  body: number,
  second: number,
): boolean {
  return requests.some(({ members }) =>
    members.some(
      ({ part, from, to }) => part.body === body && part.loose === null && seconds[from]! <= second && second <= seconds[to]!,
    ),
  );
}
