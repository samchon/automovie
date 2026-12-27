import { divideAllocated } from "./divideAllocated";

/**
 * Divide a mass between two groups of parts so that the whole balances on a plane, by the
 * law of the lever. Within a group it goes as `divideAllocated` says.
 *
 * Where no split balances it, the group that would weigh less than nothing gets nothing,
 * which is the nearest that a split comes.
 *
 * @param parts Each part with its `arm`, the signed distance of its centre from the plane in
 *   metres, and whether it is one of the first group.
 * @param kilograms The mass that the parts take together.
 * @param fixed The mass that is known already in kilograms, and its first moment about the
 *   plane.
 * @returns The mass of each part, and how far the whole then lies from the plane in metres.
 *   That is null where the split balances it.
 */
export function balanceAllocated(
  parts: readonly {
    readonly share: number | null;
    readonly volume: number;
    readonly arm: number;
    readonly first: boolean;
  }[],
  kilograms: number,
  fixed: { readonly kilograms: number; readonly moment: number },
): { readonly masses: readonly number[]; readonly off: number | null } {
  const reaches: readonly number[] = [true, false].map((first): number => {
    const group = parts.filter((part) => part.first === first);
    const weights: readonly number[] = divideAllocated(group, 1);
    return group.reduce((sum, { arm }, i) => sum + weights[i]! * arm, 0);
  });
  const [a, b] = [reaches[0]!, reaches[1]!];
  // The moments of both groups and of what is fixed add up to none.
  const exact: number = a === b
    ? 0.5
    : (-fixed.moment / kilograms - b) / (a - b);
  const split: number = Math.max(0, Math.min(1, exact));
  const masses: number[] = parts.map(() => 0);
  for (const first of [true, false]) {
    const places: readonly number[] = parts.flatMap((part, i) =>
      part.first === first ? [i] : [],
    );
    const own: readonly number[] = divideAllocated(
      places.map((i) => parts[i]!),
      kilograms * (first ? split : 1 - split),
    );
    for (const [k, i] of places.entries()) masses[i] = own[k]!;
  }
  return {
    masses,
    off: a !== b && exact > 0 && exact < 1
      ? null
      : (fixed.moment + kilograms * (split * a + (1 - split) * b)) /
        (fixed.kilograms + kilograms),
  };
}
