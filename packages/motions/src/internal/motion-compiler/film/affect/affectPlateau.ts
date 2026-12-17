import type { IAffectKey } from "./IAffectKey";

/** A value held between a rise and a fall, each a share of the length. */
export function affectPlateau(
  length: number,
  rise: number,
  fall: number,
): readonly IAffectKey[] {
  return [
    [0, 0],
    [rise * length, 1],
    [(1 - fall) * length, 1],
    [length, 0],
  ];
}
