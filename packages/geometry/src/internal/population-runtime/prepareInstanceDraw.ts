import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IPopulationFinding } from "./IPopulationFinding";
import type { TellPopulation } from "./TellPopulation";
import { refusePopulation } from "./refusePopulation";

/** Prepare only the weighted branch. A supplied name has already missed. */
export function prepareInstanceDraw<
  Choice extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">,
>(
  population: IAutoMovieSelectInstancePrototype.IPopulation<Choice>,
  tell: TellPopulation = refusePopulation,
): (slot: number, missing?: string) => Choice {
  const choices: readonly Choice[] = population.prototypes;
  const invalid: IPopulationFinding[] = [];
  const positive: Choice[] = [];
  const ends: number[] = [];
  const weights: number[] = [];
  let total: number = 0;
  for (let index: number = 0; index < choices.length; ++index) {
    const choice: Choice = choices[index]!;
    const weight: number = choice.weight;
    const usable: boolean = weight >= 0 && weight < Infinity;
    if (usable === false) {
      invalid.push({
        kind: "range",
        path: `prototypes[${index}].weight`,
        message: `Population "${population.id}" prototype "${choice.id}" has weight ${weight}; a weight is a finite number of zero or more.`,
        value: weight,
      });
    } else if (weight > 0) {
      positive.push(choice);
      weights.push(weight);
      total += weight;
      ends.push(total);
    }
  }
  // For at most 2^32 entries, the sums and the scaled draw each have
  // less than (n + 2) epsilons of relative error. Include subnormal rounding.
  const uncertainty: number = (positive.length + 2) *
    (Number.EPSILON * total + Number.MIN_VALUE);
  let exact: bigint[] | undefined;
  function exactEnds(): bigint[] {
    if (exact === undefined) {
      exact = finiteBinary64Grid(weights);
      for (let i: number = 1; i < exact.length; ++i)
        exact[i] = exact[i - 1]! + exact[i]!;
    }
    return exact;
  }

  return (slot, missing): Choice => {
    if (choices.length === 0)
      throw new Error(`Population "${population.id}" has no prototype choices.`);
    if (missing !== undefined)
      tell({
        kind: "type",
        path: "explicit",
        message: `Population "${population.id}" slot ${slot} references missing prototype "${missing}".`,
        value: missing,
      });
    for (const finding of invalid) tell(finding);
    if (positive.length === 0) {
      tell({
        kind: "range",
        path: "prototypes",
        message: `Population "${population.id}" slot ${slot} draws among ${choices.length} prototypes whose weights are all zero.`,
        value: 0,
      });
      return choices[0]!;
    }
    if (positive.length === 1) return positive[0]!;
    const sample: number = seededValue(population.seed, slot, 0x70726f74);
    let low: number = 0;
    let high: number = positive.length - 1;
    // A seeded draw is an integer divided by 2^32. Resolve only ambiguous
    // cumulative boundaries on the exact shared grid, once per table.
    const unsafe: boolean = total === Infinity || total < MINIMUM_NORMAL_BINARY64 * 4_294_967_296;
    const ticket: number = unsafe ? 0 : sample * total;
    let scaled: bigint | undefined;
    while (low < high) {
      const mid: number = low + Math.floor((high - low) / 2);
      const end: number = ends[mid]!;
      let before: boolean;
      if (unsafe || Math.abs(ticket - end) <= uncertainty) {
        const grid: bigint[] = exactEnds();
        scaled ??= BigInt(sample * 4_294_967_296) * grid[grid.length - 1]!;
        before = scaled < (grid[mid]! << 32n);
      } else before = ticket < end;
      if (before) high = mid;
      else low = mid + 1;
    }
    return positive[low]!;
  };
}
