import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { prepareInstanceDraw } from "./prepareInstanceDraw";

export function selectInstancePrototype<T extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">>(
  source: IAutoMovieSelectInstancePrototype.IPopulation<T>, slot: number, explicit?: string, tell?: TellPopulation,
): T {
  if (explicit !== undefined) {
    const match: T | undefined = source.prototypes.find(
      (choice): boolean => choice.id === explicit,
    );
    if (match !== undefined) return match;
  }
  return prepareInstanceDraw(source, tell)(slot, explicit);
}
