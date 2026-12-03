/**
 * The tone curve that maps exposed linear scene light into the displayable
 * range before the clamp and the sRGB output encoding.
 *
 * Every curve but `none` is three.js's own shader function at unit exposure, so
 * the compiled-scene pass, which three.js tone maps, the film draw path, which
 * compiles the same three.js chunk, and the engine's CPU reference
 * `respondAutoMovieFilmColor` give one result:
 *
 * - `none`: the value passes on, and anything above one clips at the encoding;
 *   the stylized toon path.
 * - `acesFilmic`: the fit of the ACES reference rendering and output transforms
 *   with three.js's 1 / 0.6 brightening. It desaturates and turns the hue of
 *   saturated highlights.
 * - `agx`: the AgX log-encoded sigmoid in Rec. 2020 primaries with its inset and
 *   outset matrices, as Filament and Blender define it. It rolls highlights off
 *   toward white more gently than ACES.
 * - `neutral`: Khronos PBR Neutral. It keeps base colour under normal light and
 *   compresses only the peak toward white, so the hue of every input is kept.
 */
export type AutoMovieToneMapping =
  /** No curve; values above one clip. */
  | "none"

  /** ACES filmic fit, brightened by 1 / 0.6. */
  | "acesFilmic"

  /** AgX log sigmoid in Rec. 2020. */
  | "agx"

  /** Khronos PBR Neutral, hue preserving. */
  | "neutral";
