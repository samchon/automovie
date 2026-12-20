import type { IAutoMovieCompiledInstancePrototype, IAutoMovieSelectInstancePrototype } from "@automovie/interface";

import { prepareSelectInstancePrototype } from "./prepareSelectInstancePrototype";

export function selectInstancePrototype<T extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">>(
  source: IAutoMovieSelectInstancePrototype.IInstanceSet<T>, slot: number, explicit?: string,
): T {
  return prepareSelectInstancePrototype(source)(slot, explicit);
}
