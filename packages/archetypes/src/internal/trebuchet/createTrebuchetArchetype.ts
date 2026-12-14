import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrebuchet } from "../../siege/AutoMovieArchetypeTrebuchet";
import { createSiegeEngineArchetype } from "../stage-mechanisms/createSiegeEngineArchetype";
import { canonicalizeTrebuchetModel } from "./canonicalizeTrebuchetModel";

/**
 * Construct an articulated counterweight trebuchet with canonicalized rest frames.
 *
 * @param params Optional scene id and dimension overrides within Saimre's bands.
 * @param seed Resolves unspecified dimensions inside their bands.
 * @returns The admitted trebuchet archetype or independent authored findings.
 */
export function createTrebuchetArchetype(
  params: AutoMovieArchetypeTrebuchet.IParams | undefined = undefined,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTrebuchet.Affordance,
  AutoMovieArchetypeTrebuchet.Dimension
> {
  const constructed: AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  > = createSiegeEngineArchetype(
    {
      ...params,
      id: params?.id ?? "trebuchet",
      kind: "trebuchet",
    },
    seed,
  );
  if (!constructed.success) return constructed;
  return {
    ...constructed,
    value: canonicalizeTrebuchetModel(constructed.value),
  };
}
