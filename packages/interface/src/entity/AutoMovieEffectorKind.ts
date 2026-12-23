/**
 * What an effector touches the world with: the closed set foot placement,
 * ground fit, grips and support polygons read to choose their contact model.
 *
 * - `"hand"`: a palm and its digits.
 * - `"foot"`: a plantigrade sole, a person's or a bear's.
 * - `"hoof"`: an ungulate's hoof, planted on its sole.
 * - `"paw"`: a digitigrade paw, a dog's or a cat's.
 * - `"wheel"`: a tyre's contact patch, rolling without slip.
 * - `"mouth"`: a muzzle that grips or grazes.
 * - `"pelvis"`: a seat's contact, sitting or astride.
 * - `"head"`: a head that bears or butts.
 * - `"tool"`: a working point of a mechanism, a blade's tip or a crane's hook.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export type AutoMovieEffectorKind =
  | "hand"
  | "foot"
  | "hoof"
  | "paw"
  | "wheel"
  | "mouth"
  | "pelvis"
  | "head"
  | "tool";
