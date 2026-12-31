import type { IAutoMoviePart } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IArchetypeCase } from "../IArchetypeCase";

/** Publish both surfaces of the same specimen with identical inspection promises and pose. */
export function pairedPartCases(
  name: string,
  build: () => IAutoMoviePart,
  checks: Pick<IArchetypeCase.IBuilt, "state" | "promises">,
): Readonly<Record<string, IArchetypeCase>> {
  const high = name + "-detail-high";
  return {
    [name]: { ...checks, create: () => AutoMovieArchetypePart.model(name, AutoMovieArchetypePart.use(build(), { detail: "low" })) },
    [high]: { ...checks, create: () => AutoMovieArchetypePart.model(high, AutoMovieArchetypePart.use(build(), { detail: "high" })) },
  };
}
