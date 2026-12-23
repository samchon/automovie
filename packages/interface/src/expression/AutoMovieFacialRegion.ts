/**
 * A region of the face that a facial part may be limited to.
 *
 * - `upperFace`: the brows.
 * - `eyes`: the lids and the direction of the eyes.
 * - `midFace`: the cheeks, the nose and the folds beside it.
 * - `lowerFace`: the lips, the chin and the cords of the neck.
 * - `jaw`: the lower jaw's opening and travel.
 * - `tongue`: the tongue.
 *
 * Every facial channel lies in one region.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export type AutoMovieFacialRegion =
  | "upperFace"
  | "eyes"
  | "midFace"
  | "lowerFace"
  | "jaw"
  | "tongue";
