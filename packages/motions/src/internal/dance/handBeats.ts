import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHandPlace } from "../gesture/IHandPlace";
import type { IDanceRoutine } from "./IDanceRoutine";

/** One hand at a new place on every beat, there for a quarter of it. */
export function handBeats(
  side: AutoMovieHumanSide,
  places: readonly IHandPlace[],
): readonly IDanceRoutine.IHand[] {
  return places.map((place, beat) => ({
    at: beat * 4,
    until: beat * 4 + 1,
    side,
    place,
  }));
}
