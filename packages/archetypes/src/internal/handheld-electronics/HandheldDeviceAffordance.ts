/**
 * The affordance ids across the handheld devices; each kind builds its own
 * subset, and its producer's `Affordance` lists that subset:
 *
 * - `grip`: the hand's power grip on the case's back, taken across the case's
 *   `thickness`: over the lower 60% of a phone's or remote's height, the full
 *   height of a tablet or radio, or a camera's grip bar.
 * - `pinch`: a phone's or remote's lateral pinch across its width, 2 cm above
 *   its bottom.
 * - `support`: a camera's lower outer edge, braced from below by the other
 *   hand.
 * - `screen`: a phone's or tablet's front display, or a camera's rear screen.
 * - `lens`: a camera's lens front, or a phone's camera lens.
 * - `button`: a remote's button, or a camera's shutter button.
 * - `speaker`: a radio's front speaker grille.
 */
export type HandheldDeviceAffordance =
  | "grip"
  | "pinch"
  | "support"
  | "screen"
  | "lens"
  | "button"
  | "speaker";
