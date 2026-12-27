import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import { productionSoundFinding } from "./productionSoundFinding";

/**
 * Tell which events are silent because nobody states how they sound: one warning for each
 * kind of event, with the seconds of the film where they happen.
 *
 * A contact is none of them, since it sounds from the materials of its bodies.
 */
export function silentEvents(
  events: readonly IAutoMovieProductionSoundEvent[],
): readonly IAutoMovieConstraintError[] {
  const silent: Map<string, IAutoMovieProductionSoundEvent[]> = new Map();
  for (const event of events) {
    if (event.kind === "contact" || event.sound?.source) continue;
    const alike: IAutoMovieProductionSoundEvent[] | undefined = silent.get(
      event.kind,
    );
    if (alike) alike.push(event);
    else silent.set(event.kind, [event]);
  }
  return [...silent].map(([kind, alike]) => ({
    ...productionSoundFinding(
      "coverage",
      `$input.plan.events[${events.indexOf(alike[0]!)}].sound.source`,
      alike.map(({ timeSeconds }): number => timeSeconds),
      "A recording or a graph for every event that is meant to be heard",
      `${alike.length} of the events are of the kind "${kind}" and state no sound, so they are silent.`,
      "State the `sound.source` of the event in its shot, or leave it silent.",
    ),
    severity: "warning",
    location: { subject: alike[0]!.event, filmTime: alike[0]!.timeSeconds },
  }));
}
