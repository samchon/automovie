import type { IAutoMoviePart } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IArchetypeCase } from "../IArchetypeCase";

/** Publish both surfaces of the same specimen with identical inspection promises and pose. */
export function pairedPartCases(
  name: string,
  build: () => IAutoMoviePart,
  checks: Pick<IArchetypeCase.IBuilt, "state" | "promises">,
): Readonly<Record<string, IArchetypeCase>> {
  const high = name + "-detail-high";
  return {
    [name]: { ...checks, create: () => A.model(name, A.use(build(), { detail: "low" })) },
    [high]: { ...checks, create: () => A.model(high, A.use(build(), { detail: "high" })) },
  };
}
