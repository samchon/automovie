import type { IWayShape } from "./IWayShape";

/**
 * The way of a frame that has nowhere to go: it stays where it is.
 *
 * @param count Declared points. All of them are passed at the end.
 * @param farthest Greatest distance from one of them.
 */
export function standAt(
  place: readonly number[],
  count: number,
  farthest: number = 0,
): IWayShape {
  return {
    place: {
      times: [0, 1],
      coefficients: place.flatMap((value) => [value, 0, 0, 0]),
    },
    passes: Array.from({ length: count }, () => 1),
    corners: [],
    farthest,
    backward: () => false,
  };
}
