import type {
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";

export function mergeOperationClock(
  phases: IPhasePlan,
  operation: Pick<IPhasePlan, "seconds" | "events"> & { readonly anchors: Readonly<Record<string, number>> },
  omitPhaseEvents: boolean,
): IAutoMovieResult<IPhasePlan, Registry.IRelative<string>, null> {
  if (operation.seconds !== phases.seconds) return motionFailure("motion.phase", "timing", phases.seconds,
    "the complete physical clock", "The phase sequence changes the duration of the movement.");
  const names = new Map(phases.instants.map((anchor) => [anchor.name, anchor]));
  const instants: Reader.IAnchor[] = [...phases.instants];
  for (const [name, filmSecond] of Object.entries(operation.anchors)) {
    const previous = names.get(name);
    if (previous && previous.filmSecond !== filmSecond)
      return motionFailure("motion.phase", "conflict", name, "a single time for each instant",
        "The operation and sequence place the same instant at different times.");
    if (!previous) instants.push({ name, filmSecond });
  }
  const events = omitPhaseEvents ? [] : [...phases.events];
  const emitted = new Set(events.map((event) => event.name));
  for (const event of operation.events)
    if (!emitted.has(event.name)) events.push(event);
  const order = (a: Reader.IAnchor, b: Reader.IAnchor) => a.filmSecond -
    b.filmSecond;
  return {
    success: true,
    value: {
      ...phases,
      instants: instants.sort(order),
      events: events.sort(order),
    },
  };
}
