import { roundedSum } from "../model-draw/roundedSum";
import { divideAllocated } from "./divideAllocated";

/**
 * Divide a mass between two groups of parts so that the whole balances on a plane, by the
 * law of the lever. Within a group it goes as `divideAllocated` says.
 *
 * Arms that rounding alone parts are one arm, and the groups then take half each. A group
 * takes exactly nothing only where the other one balances the whole within rounding, or
 * where no split balances it. That is then the nearest that a split comes.
 *
 * Sums follow the order of `parts`, so the caller fixes that order.
 *
 * @param parts Each part with its `arm`, the signed distance of its centre from the plane in
 *   metres, and whether it is one of the first group. Each group has a part.
 * @param kilograms The mass that the parts take together.
 * @param fixed The mass that is known already in kilograms, its first moment about the
 *   plane, and how far rounding may have moved that moment.
 * @param near The distance in metres within which two arms are one.
 * @returns The mass of each part, the share of the first group, and how far the whole then
 *   lies from the plane in metres. That is null where the split balances it.
 */
export function balanceAllocated(
  parts: readonly {
    readonly share: number | null;
    readonly volume: number;
    readonly arm: number;
    readonly first: boolean;
  }[],
  kilograms: number,
  fixed: { readonly kilograms: number; readonly moment: number; readonly error?: number },
  near: number = 0,
): { readonly masses: readonly number[]; readonly split: number; readonly off: number | null } {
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
  const a: IGroup = groupOf(firstGroup, near);
  const b: IGroup = groupOf(secondGroup, near);
  const total: number = fixed.kilograms + kilograms;
  const missed = (part: number): number =>
    (fixed.moment + kilograms * (part * a.arm + (1 - part) * b.arm)) / total;
  const bound = (part: number): number =>
    ((fixed.error ?? 0) + roundedSum([
      { factor: 1, term: { value: fixed.moment, error: 0 } },
      { factor: kilograms * part, term: { value: a.arm, error: a.error } },
      { factor: kilograms * (1 - part), term: { value: b.arm, error: b.error } },
    ])) / total;
  const balances = (part: number): boolean =>
    Math.abs(missed(part)) <= bound(part);

  // Dividing by a difference that is only rounding would send all of the
  // mass to one side, though every split has the same moment.
  const one: boolean = Math.abs(a.arm - b.arm) <= Math.max(a.error, b.error);
  let split: number = 0.5;
  let held: boolean = false;
  if (!one) {
    // The moments of both groups and of what is fixed add up to none.
    const exact: number = (-fixed.moment / kilograms - b.arm) / (a.arm - b.arm);
    const all: boolean = balances(1);
    const none: boolean = balances(0);
    // Rounding must not leave a trace of mass on the far end of the lever.
    // Where both ends balance, the parts are too light to tell them apart.
    split = all === none ? Math.max(0, Math.min(1, exact)) : all ? 1 : 0;
    held = all || none || (exact >= 0 && exact <= 1);
  }
  const masses: number[] = new Array<number>(parts.length).fill(0);
  const firstKg: number = kilograms * split;
  const secondKg: number = kilograms * (1 - split);
  for (let k: number = 0; k < firstPlaces.length; ++k)
    masses[firstPlaces[k]!] = firstKg * a.weights[k]!;
  for (let k: number = 0; k < secondPlaces.length; ++k)
    masses[secondPlaces[k]!] = secondKg * b.weights[k]!;
  return { masses, split, off: held || balances(split) ? null : missed(split) };
}

interface IGroup {
  readonly weights: readonly number[];
  readonly arm: number;
  readonly error: number;
}

/** The parts of one group as a single weight on the lever. */
function groupOf(
  rows: readonly { readonly share: number | null; readonly volume: number; readonly arm: number }[],
  near: number,
): IGroup {
  const weights: readonly number[] = divideAllocated(rows, 1);
  return {
    weights,
    arm: rows.reduce((sum, { arm }, i) => sum + weights[i]! * arm, 0),
    error: roundedSum(rows.map(({ arm }, i) => ({
      factor: weights[i]!, term: { value: arm, error: near },
    }))),
  };
}
