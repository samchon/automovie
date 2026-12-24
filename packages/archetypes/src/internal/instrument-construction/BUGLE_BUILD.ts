import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";

/** The build of a bugle. All of it is authored: none was measured. */
export const BUGLE_BUILD: AutoMovieArchetypeBugle.IBuild = {
  bore: 0.86,
  fold: 0.4,
  bell: [
    { along: 0.3, open: 0.06 },
    { along: 0.6, open: 0.2 },
    { along: 0.82, open: 0.45 },
    { along: 0.94, open: 0.72 },
  ],
  mouthpiece: { length: 4, wide: 1.9, cup: 1.2 },
};
