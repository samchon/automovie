/**
 * The class of material a model sounds as when it is struck.
 *
 * The production mixer synthesizes a contact from each participant's class,
 * size and the impact speed: a class selects the resonant mode ratios, their
 * damping and how long the two surfaces stay in contact. Rigid classes ring at
 * a pitch inversely proportional to the struck object's size; `soft` has no
 * ringing body and sounds as a short damped thud whatever its size.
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
  | "glass";
