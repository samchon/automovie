import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";

/** Authored colors of the wind instruments; none was matched to a product. */
export const WIND_COLORS: Readonly<AutoMovieArchetypeWindInstrument.IColors> = {
  flute: { tube: "#d8dbe0", key: "#c3c7cd", hole: "#17171a" },
  saxophone: {
    body: "#c8a24a",
    bell: "#d7b566",
    key: "#e8e9ec",
    mouthpiece: "#17171a",
  },
  trumpet: {
    body: "#c8a24a",
    bell: "#d7b566",
    mouthpiece: "#e8e9ec",
    piston: "#e8e9ec",
    button: "#f1efe8",
  },
};
