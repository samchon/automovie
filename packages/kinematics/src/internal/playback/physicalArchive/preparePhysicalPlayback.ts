import type { IAutoMoviePhysicalPlayback } from "@automovie/interface";
import type { IAutoMoviePhysicsHistory } from "@automovie/physics";

import { playbackOf } from "./playbackOf";
import { segmentComponents } from "./segmentComponents";

/** Bind the solver's immutable history without serializing a second copy. */
export function preparePhysicalPlayback(
  history: IAutoMoviePhysicsHistory,
  identity: string,
): IAutoMoviePhysicalPlayback {
  const { frames, rate, end, contacts, ownership, impulses } = history;
  const records = Object.entries(frames[0]!.bodies).flatMap(([body, bones]) =>
    Object.entries(bones).map(([bone, first]) => {
      const initial = segmentComponents(first);
      const held = frames.every((frame) => segmentComponents(frame.bodies[body]![bone]!)
        .every((value, index) => Object.is(value, initial[index])));
      return { body, bone, held };
    }));
  function freeze(value: unknown): void {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      for (const field of Object.values(value)) freeze(field);
      Object.freeze(value);
    }
  }
  const events = structuredClone({ contacts, ownership, impulses });
  freeze(events);
  return playbackOf(
    identity,
    end,
    rate,
    events,
    records,
    ({ body, bone }, index) =>
      structuredClone(frames[index]!.bodies[body]![bone]!),
  );
}
