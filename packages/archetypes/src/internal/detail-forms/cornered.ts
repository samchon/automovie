import type { IDetailForm } from "./IDetailForm";

/** Points of a quarter turn at every 22.5 degrees. */
const QUARTER = [
  [1, 0],
  [0.92388, 0.382683],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0.382683, 0.92388],
  [0, 1],
] as const;

/**
 * A rectangle with rounded corners, counterclockwise from its right side.
 *
 * @param u The radius along the first axis, a share of the half size there.
 * @param v The radius along the second axis, a share of the half size there.
 */
export function cornered(u: number, v: number = u): IDetailForm.Outline {
  const corner = (right: 1 | -1, up: 1 | -1) =>
    QUARTER.map(([along, across]) =>
      [right * (1 - u + u * along), up * (1 - v + v * across)] as const);
  // A quarter runs clockwise where one of its two directions is turned round.
  return [
    ...corner(1, 1),
    ...corner(-1, 1).reverse(),
    ...corner(-1, -1),
    ...corner(1, -1).reverse(),
  ];
}
