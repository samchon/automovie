/**
 * A coarse mask selecting surviving bone and expression channels.
 *
 * The closed names are fixed channel groups: `lowerBody` (hips/root and both
 * legs), `upperBody` (spine, both arms, hands), `head` (neck and head), `face`
 * (expression/morph channels) and `fullBody` (all body bones, no expressions).
 * `CompilePerformance` retains expressions only for `face`; with one region it
 * keeps root channels, and with layered regions only `lowerBody` and `fullBody`
 * keep root.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export type AutoMovieBodyRegion =
  | "lowerBody"
  | "upperBody"
  | "head"
  | "face"
  | "fullBody";
