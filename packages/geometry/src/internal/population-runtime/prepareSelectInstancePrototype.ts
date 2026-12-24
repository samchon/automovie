import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { TellPopulation } from "./TellPopulation";
import { refusePopulation } from "./refusePopulation";

const seededValue = AutoMovieGeometryMath.seededValue;

/**
 * Prepare a population's choice of model per place: the one a slot names, or a draw by
 * the declared weights.
 *
 * A name that the table lacks is told and the slot draws. A slot that draws tells
 * weights that name no share: a negative or infinite one, which is never drawn,
 * or a table that sums to zero, which gives its first choice. A population whose slots
 * all name their model needs no weights. An empty table has nothing to give.
 */
export function prepareSelectInstancePrototype<
  Choice extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">,
>(
  population: IAutoMovieSelectInstancePrototype.IPopulation<Choice>,
  tell: TellPopulation = refusePopulation,
): (slot: number, explicit: string | undefined) => Choice {
  const choices: readonly Choice[] = population.prototypes;
  if (choices.length === 0) return (): never => {
    throw new Error(
      `Population "${population.id}" has no prototype choices.`,
    );
  };
  const byId = new Map<string, Choice>();
  for (const choice of choices)
    if (!byId.has(choice.id)) byId.set(choice.id, choice);
  // One running sum serves the total and the draw, so rounding cannot carry a
  // sample past the last choice with a share.
  let total: number = 0;
  const shares: { choice: Choice; end: number }[] = [];
  const unweighted: Choice | undefined = choices.find(
    ({ weight }: Choice): boolean => !(weight >= 0 && weight < Infinity),
  );
  for (const choice of choices)
    if (choice.weight > 0 && choice.weight < Infinity)
      shares.push({ choice, end: (total += choice.weight) });
  return (slot, explicit) => {
    if (explicit !== undefined) {
      const selected = byId.get(explicit);
      if (selected !== undefined) return selected;
      tell({
        kind: "type",
        path: "explicit",
        message: `Population "${population.id}" slot ${slot} references missing prototype "${explicit}".`,
        value: explicit,
      });
    }
    if (unweighted !== undefined)
      tell({
        kind: "range",
        path: `prototypes[${choices.indexOf(unweighted)}].weight`,
        message: `Population "${population.id}" prototype "${unweighted.id}" has weight ${unweighted.weight}; a weight is a finite number of zero or more.`,
        value: unweighted.weight,
      });
    if (shares.length === 0) {
      tell({
        kind: "range",
        path: "prototypes",
        message: `Population "${population.id}" slot ${slot} draws among ${choices.length} prototypes whose weights are all zero.`,
        value: 0,
      });
      return choices[0]!;
    }
    const sample: number =
      seededValue(population.seed, slot, 0x70726f74) * total;
    // The last share ends at the total, which rounding can bring the sample to.
    const drawn: number = shares.findIndex(({ end }): boolean => sample < end);
    return shares.at(drawn)!.choice;
  };
}
