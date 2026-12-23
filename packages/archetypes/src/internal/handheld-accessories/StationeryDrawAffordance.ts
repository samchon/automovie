/**
 * The stationery affordance ids: `grip` and `face` on every kind; a book's
 * cover `hinge` and its free `edge`, and its leaf's `page` hinge and
 * `page-edge`; a click pen's `clickButton` and the
 * `clickButtonPad` a thumb presses it on; a clipboard's `clip` hinge with its
 * `clipLever` and `clipJaw`; and a folded map's crease `fold`, the moving panel's `fold-edge` and the fixed layer's `support-grip`. The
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
  | "page"
  | "page-edge"
  | "fold"
  | "fold-edge"
  | "support-grip";
