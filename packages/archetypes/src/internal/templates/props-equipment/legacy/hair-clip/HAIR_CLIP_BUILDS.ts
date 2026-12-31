import type { AutoMovieArchetypeHairClip } from "../../../../../templates/props/AutoMovieArchetypeHairClip";
import { quotient } from "../authored-measures/quotient";

/** The builds of the hair fasteners. The sizes are estimates that an author can state over. */
export const HAIR_CLIP_BUILDS: AutoMovieArchetypeHairClip.IBuilds = {
  clawClip: {
    leftTeeth: [-0.4, 0, 0.4],
    rightTeeth: [-0.2, 0.2],
    barrel: 1,
  },
  bobbyPin: {
    crimps: [
      { along: 0.35, inward: 0 },
      { along: 0.45, inward: 1 },
      { along: 0.55, inward: 0 },
      { along: 0.65, inward: 1 },
      { along: 0.75, inward: 0 },
      { along: 1, inward: quotient<never>(2, 3) },
    ],
  },
  headband: { closing: 20 },
};
