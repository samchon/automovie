/**
 * The stationery affordance ids: `grip` and `face` on every kind; the `hinge` of
 * a book's front half and its free `edge`, the `cover` hinge and `cover-edge`,
 * and its leaf's `page` hinge and `page-edge`; a click pen's `clickButton` and
 * the `clickButtonPad` a thumb presses it on; a clipboard's `clip` hinge with
 * its `clipLever` and `clipJaw`; and a folded map's creases `fold`, `fold-2` and
 * so on, the last panel's `fold-edge` and the fixed layer's `support-grip`. The
 * public `AutoMovieArchetypeStationery.Affordance` states each one's place.
 */
export type StationeryDrawAffordance =
  | "grip"
  | "face"
  | "clickButton"
  | "clickButtonPad"
  | "clip"
  | "clipLever"
  | "clipJaw"
  | "hinge"
  | "edge"
  | "cover"
  | "cover-edge"
  | "page"
  | "page-edge"
  | "fold"
  | `fold-${number}`
  | "fold-edge"
  | "support-grip";
