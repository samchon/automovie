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
  type Item = (typeof parts)[number];
  const firstPlaces: number[] = [];
  const firstGroup: Item[] = [];
  const secondPlaces: number[] = [];
  const secondGroup: Item[] = [];
  for (let i: number = 0; i < parts.length; ++i) {
    const part: Item = parts[i]!;
    if (part.first) {
      firstPlaces.push(i);
      firstGroup.push(part);
    } else {
      secondPlaces.push(i);
      secondGroup.push(part);
    }
  }
  const weightsA: readonly number[] = divideAllocated(firstGroup, 1);
  const weightsB: readonly number[] = divideAllocated(secondGroup, 1);
  const a: number = firstGroup.reduce((sum, { arm }, i) => sum + weightsA[i]! * arm, 0);
  const b: number = secondGroup.reduce((sum, { arm }, i) => sum + weightsB[i]! * arm, 0);
  // The moments of both groups and of what is fixed add up to none.
  const exact: number = a === b
    ? 0.5
    : (-fixed.moment / kilograms - b) / (a - b);
  const split: number = Math.max(0, Math.min(1, exact));
  const masses: number[] = new Array<number>(parts.length).fill(0);
  const firstKg: number = kilograms * split;
  const secondKg: number = kilograms * (1 - split);
  for (let k: number = 0; k < firstPlaces.length; ++k)
    masses[firstPlaces[k]!] = firstKg * weightsA[k]!;
  for (let k: number = 0; k < secondPlaces.length; ++k)
    masses[secondPlaces[k]!] = secondKg * weightsB[k]!;
  // With distinct arms both endpoints of the achievable interval belong
  // to it. Coincident arms have one attainable moment, at every split.
  if (a !== b && exact >= 0 && exact <= 1) return { masses, off: null };
  const moment = fixed.moment + kilograms * (a === b ? a : split * a + (1 - split) * b);
  return { masses, off: moment === 0 ? null : moment / (fixed.kilograms + kilograms) };
}
