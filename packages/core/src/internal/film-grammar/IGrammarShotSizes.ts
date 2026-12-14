import type { Framing } from "./Framing";

/**
 * A shot's measured size at its two edited boundaries.
 *
 * A boundary no film-grammar check reads is `null` without being measured:
 * the first shot's start unless it declares a size, and an end unless the shot
 * declares a size or shares its primary subject with the next shot.
 */
export interface IGrammarShotSizes {
  /** Size at the shot's first edited instant. */
  start: Framing;

  /** Size at the shot's last edited instant. */
  end: Framing;
}
