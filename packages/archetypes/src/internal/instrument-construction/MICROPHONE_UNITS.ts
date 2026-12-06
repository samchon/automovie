import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMicrophone } from "../../music/AutoMovieArchetypeMicrophone";

/** Each microphone dimension's unit. */
export const MICROPHONE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeMicrophone.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  head: "m",
  tail: "m",
  minHeight: "m",
  maxHeight: "m",
  boom: "m",
  spread: "m",
  mass: "kg",
};
