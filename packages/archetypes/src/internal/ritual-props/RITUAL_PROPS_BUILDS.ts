import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";

/** The builds of the ritual props. The sizes are estimates that an author can state over. */
export const RITUAL_PROPS_BUILDS: AutoMovieArchetypeRitualProps.IBuilds = {
  meditationCushion: {
    panel: [
      { at: 0, radius: 0.74 },
      { at: 0.05, radius: 0.87 },
    ],
    piping: [
      { at: 0.05, radius: 0.89 },
      { at: 0.07, radius: 0.89 },
    ],
    side: [
      { at: 0.07, radius: 0.88 },
      { at: 0.17, radius: 0.96 },
      { at: 0.33, radius: 1 },
      { at: 0.67, radius: 1 },
      { at: 0.83, radius: 0.96 },
      { at: 0.93, radius: 0.88 },
    ],
  },
  prayerMat: {
    border: { from: 0.04, to: 0.08 },
    arch: [
      { across: -0.3, along: -0.42 },
      { across: 0.3, along: -0.42 },
      { across: 0.3, along: 0.2 },
      { across: 0.27, along: 0.27 },
      { across: 0.17, along: 0.34 },
      { across: 0, along: 0.42 },
      { across: -0.17, along: 0.34 },
      { across: -0.27, along: 0.27 },
      { across: -0.3, along: 0.2 },
    ],
    tassels: { count: 24, width: 0.6, length: 0.03, root: 0.2, thickness: 0.5 },
  },
  incenseBurner: {
    body: [
      { at: 0, radius: 0.72 },
      { at: 0.35, radius: 0.9 },
      { at: 0.7, radius: 0.98 },
      { at: 1, radius: 1 },
    ],
    mouth: [
      { at: 0.5, radius: 0.98 },
      { at: 1, radius: 0.91 },
    ],
    feet: 0.54,
    ash: 0.07,
  },
};
