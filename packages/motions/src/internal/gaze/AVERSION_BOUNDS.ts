import { AVERSION_SHARES } from "./AVERSION_SHARES";
import type { GlanceAversion } from "./GlanceAversion";

/**
 * Each aversion with the shares summed in order up to its own, the bound a
 * draw stays under, summed once.
 */
export const AVERSION_BOUNDS: readonly (readonly [GlanceAversion, number])[] =
  AVERSION_SHARES.reduce(
    (
      bounds: (readonly [GlanceAversion, number])[],
      [direction, share]: readonly [GlanceAversion, number],
    ): (readonly [GlanceAversion, number])[] => [
      ...bounds,
      [direction, (bounds.at(-1)?.[1] ?? 0) + share],
    ],
    [],
  );
