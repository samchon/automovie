import type { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";

/** The build of a dart whose author states none; the sizes are estimates. */
export const DART_BUILD: AutoMovieArchetypeDart.IBuild = {
  needle: 0.35,
  stem: 0.7,
  flight: {
    long: 1.1,
    thick: 0.008,
    edge: [
      { out: 0.6, up: 0 },
      { out: 1, up: 0.3 },
      { out: 1, up: 0.55 },
    ],
  },
};
