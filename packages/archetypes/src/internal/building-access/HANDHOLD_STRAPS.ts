import type { AutoMovieArchetypeHandhold } from "../../architecture/structure/AutoMovieArchetypeHandhold";

/**
 * Each kind's straps, metres and kilograms, the default first; a pole has one
 * read model. Each strap read, metres and kilograms, its length and its mass
 * with one of its clamping pieces: HAPPICH Halteschlaufen / Straps catalogue
 * (02/2018): straps 625 mm long for mounting without a rotary catch lock (p.
 * 76) and 673 mm with one (p. 78), each +/-4 mm, weighing 100, 125 or 150 g
 * and 110, 135 or 160 g by clamping piece, the loop 200 mm
 * (https://www.hug-technik.com/media/e0/f3/9f/1688027593/2.8.4._Halteschlaufen.pdf).
 */
export const HANDHOLD_STRAPS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeHandhold.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeHandhold.Strap,
            Readonly<Partial<Record<AutoMovieArchetypeHandhold.Dimension, number>>>
          >
        >
      >
    >
  >
> = {
  strap: {
    "625 mm, 100 g": { length: 0.625, mass: 0.1 },
    "625 mm, 125 g": { length: 0.625, mass: 0.125 },
    "625 mm, 150 g": { length: 0.625, mass: 0.15 },
    "673 mm, 110 g": { length: 0.673, mass: 0.11 },
    "673 mm, 135 g": { length: 0.673, mass: 0.135 },
    "673 mm, 160 g": { length: 0.673, mass: 0.16 },
  },
};
