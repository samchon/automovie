/**
 * Tells between which rates one freedom of a body has to stay, metres or degrees per second,
 * or `null` when any rate will do.
 */
export type IRateBound = (
  body: number,
  freedom: "root" | number,
) => readonly [least: number, most: number] | null;
