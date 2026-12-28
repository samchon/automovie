import type { RigTie } from "./RigTie";

/**
 * How far the conditions of a tie are from letting it go, below 0 where one of them is not met.
 *
 * It is the least way of a coordinate to the bound at which its condition changes, so it is
 * continuous in the values and a search can aim at the place where it vanishes.
 *
 * @param allowance By how much each coordinate may miss a range and still count as in it.
 */
export function tieMargin(
  tie: Pick<RigTie, "while">,
  values: ArrayLike<number>,
  allowance: ArrayLike<number> | null,
): number {
  let margin: number = Infinity;
  for (const { coordinate, least, most, outside } of tie.while ?? []) {
    const value: number = values[coordinate]!;
    const near: number = allowance?.[coordinate] ?? 0;
    const inside: number = Math.min(value - (least - near), most + near - value);
    // A place on the bound lies in the range, so it is not outside of it.
    margin = Math.min(margin, outside !== true ? inside : inside === 0 ? -Number.MIN_VALUE : -inside);
  }
  return margin;
}
