import type { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";

/** The build of headphones. All of it is authored: none was measured. */
export const HEADPHONES_BUILD: AutoMovieArchetypeHeadphones.IBuild = {
  sleeve: 1.25,
  arm: 0.6,
  shell: [
    { at: 0, radius: 0.8 },
    { at: 0.3, radius: 1 },
    { at: 1, radius: 1 },
  ],
  crown: 60,
  foam: 0.2,
};
