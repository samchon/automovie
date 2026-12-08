import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { ILiftInterval } from "./ILiftInterval";

/**
 * Admit the key clock and collect consecutive full-open windows per stop.
 */
export function prepareLiftSchedule(
  props: AutoMovieArchetypeEnvironment.ILiftProps,
): Map<string, ILiftInterval[]> {
  const keys: readonly AutoMovieArchetypeEnvironment.ILiftKey[] =
    props.schedule;
  if (keys.length < 2 || keys[0]?.seconds !== 0)
    throw new Error(
      "A lift schedule needs at least two keys and must start at shot second zero.",
    );
  const byStop: Map<string, ILiftInterval[]> = new Map();
  keys.forEach(
    (key: AutoMovieArchetypeEnvironment.ILiftKey, i: number): void => {
      const before: AutoMovieArchetypeEnvironment.ILiftKey | undefined =
        keys[i - 1];
      if (!Object.hasOwn(props.stops, key.stop))
        throw new Error(
          `Lift schedule key ${i} names an unknown stop: ${key.stop}.`,
        );
      if (before !== undefined && key.seconds <= before.seconds)
        throw new Error(
          `Lift schedule key ${i} at ${key.stop} needs a strictly increasing second.`,
        );
      if (before === undefined) return;
      if (
        before.stop !== key.stop &&
        (before.doors !== "closed" || key.doors !== "closed")
      )
        throw new Error(
          `Lift travel from ${before.stop} to ${key.stop} requires closed doors at both keys.`,
        );
      if (before.doors !== "open" || key.doors !== "open") return;
      const windows: ILiftInterval[] = byStop.get(key.stop) ?? [];
      const previous: ILiftInterval | undefined = windows[windows.length - 1];
      if (previous?.to === before.seconds) previous.to = key.seconds;
      else windows.push({ from: before.seconds, to: key.seconds });
      byStop.set(key.stop, windows);
    },
  );
  return byStop;
}
