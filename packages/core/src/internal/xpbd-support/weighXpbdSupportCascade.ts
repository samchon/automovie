import { xpbdSupportRegularization } from "./xpbdSupportRegularization";

/**
 * The variables' objective weights: one from `from` up to `to`, the
 * regularization elsewhere.
 */
export function weighXpbdSupportCascade(
  count: number,
  from: number,
  to: number,
): number[] {
  return new Array<number>(count)
    .fill(xpbdSupportRegularization)
    .map((value: number, i: number): number =>
      i >= from && i < to ? 1 : value,
    );
}
