import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";

export function selectInstancePrototype<T extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">>(
  source: IAutoMovieSelectInstancePrototype.IInstanceSet<T>, slot: number, explicit?: string, tell?: TellPopulation,
): T {
  return prepareSelectInstancePrototype(source, tell)(slot, explicit);
}
