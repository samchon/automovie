import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";

/**
 * The proportions of a hoodie's hood. Every length is a share of the head's girth.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the defaults of the
 *   hood's options and the shares its draft states
 */
export const HUEY_HOOD: AutoMovieArchetypeHoodie.IHood = {
  /** Degrees the neck seam rises toward the back (`hoodAngle`). */
  angle: 5,

  /** Height of the crown above the neck in front (`hoodHeight`). */
  height: 0.59,

  /** How far the rim stands back from the centre front at the top (`hoodCutback`). */
  cutback: 0.1,

  /** Length of the closed front below the rim (`hoodClosure`). */
  closure: 0.135,

  /** How far the back stands out behind the neck (`hoodDepth`). */
  depth: 0.085,

  /** The widest place of the back, a share of `height`. */
  pitch: 0.6,

  /** Length of both handles there. */
  handle: 0.1,
};
