import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";

/** The build of a bugle. The sizes are estimates that an author can state over. */
export const BUGLE_BUILD: AutoMovieArchetypeBugle.IBuild = {
  bore: 0.86,
  fold: 0.4,
  bell: [
    { along: 0.3, open: 0.06 },
    { along: 0.6, open: 0.2 },
    { along: 0.82, open: 0.45 },
    { along: 0.94, open: 0.72 },
  ],
  mouthpiece: {
    length: 4,
    shank: 1.15,
    narrows: 0.65,
    throat: 0.9,
    bore: 0.35,
    opens: 0.8,
    back: 1.71,
    wide: 1.9,
    cup: 1.2,
  },
};
