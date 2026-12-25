import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { ITimed } from "./ITimed";

/** The times of the bodies in some steps, by the numbers of these steps from `from` to before `to`. */
export function stretchesOf(
  { schedule: { seconds }, steps }: Pick<ITimed, "schedule" | "steps">,
  from: number,
  to: number = from + 1,
): readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] {
  return steps.slice(from, to).flatMap(({ stretches }) =>
    stretches.map((one) => ({
      body: one.body,
      interval: { start: seconds[one.from]!, end: seconds[one.to]! },
    })),
  );
}
