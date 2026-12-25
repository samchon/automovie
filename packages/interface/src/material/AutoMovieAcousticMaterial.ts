import type { IAutoMovieAcousticModes } from "./IAutoMovieAcousticModes";
import type { IAutoMovieAcousticSubstance } from "./IAutoMovieAcousticSubstance";

/**
 * What a model sounds as when it is struck: the name of a common class, the
 * constants of any other substance, or the modes of the body itself.
 *
 * The production mixer synthesizes a contact from each participant's material,
 * size and the impact speed. A class stands for typical constants of its
 * family: the wave speed, the damping and how long the two surfaces stay in
 * contact. Rigid classes and substances ring at the pitches of the struck
 * object's length, width and thickness; `soft` has no ringing body and sounds as
 * a short damped thud whatever its size.
 *
 * - "soft": Flesh, cloth, rubber, upholstery and other heavily damped bodies.
 * - "wood": Boards, furniture, doors and other timber.
 * - "plastic": Moulded polymer housings, toys and containers.
 * - "stone": Masonry, ceramic, concrete and natural stone.
 * - "metal": Steel, aluminium and other metal parts.
 * - "glass": Panes, bottles and glassware.
 */
export type AutoMovieAcousticMaterial =
  | "soft"
  | "wood"
  | "plastic"
  | "stone"
  | "metal"
  | "glass"
  | IAutoMovieAcousticSubstance
  | IAutoMovieAcousticModes;
