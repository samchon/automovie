import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { instancePrototypeChoices } from "./instancePrototypeChoices";

export function prepareSelectInstancePrototype<
  Choice extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">,
>(
  instanceSet: IAutoMovieSelectInstancePrototype.IInstanceSet<Choice>,
): (
  slot: number,
  explicit: string | undefined,
) => Choice | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight"> {
  const choices: readonly (
    | Choice
    | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
  )[] = instancePrototypeChoices(instanceSet);
  if (choices.length === 0) return (): never => {
    throw new Error(
      `Instance set "${instanceSet.id}" has no prototype choices.`,
    );
  };
  const byId = new Map<string, (typeof choices)[number]>();
  for (const choice of choices)
    if (!byId.has(choice.id)) byId.set(choice.id, choice);
  const total: number = choices.reduce(
    (
      sum: number,
      choice:
        | Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">
        | Choice,
    ): number => sum + choice.weight,
    0,
  );
  return (slot, explicit) => {
    if (explicit !== undefined) {
      const selected = byId.get(explicit);
      if (selected === undefined)
        throw new Error(
          `Instance set "${instanceSet.id}" slot ${slot} references missing prototype "${explicit}".`,
        );
      return selected;
    }
    let sample = seededValue(instanceSet.seed, slot, 0x70726f74) * total;
    for (let index = 0; index < choices.length - 1; ++index) {
      const choice = choices[index]!;
      if (sample < choice.weight) return choice;
      sample -= choice.weight;
    }
    return choices.at(-1)!;
  };
}
