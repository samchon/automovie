import type { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { SANITARY_PRODUCERS } from "./SANITARY_PRODUCERS";

/** Read a saved sanitary recipe and call the corresponding fixed producer. */
export function createSanitaryArchetype(
  params: AutoMovieArchetypeSanitary.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSanitary.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const kind: AutoMovieArchetypeSanitary.Kind = params.kind;
  if (!Object.hasOwn(SANITARY_PRODUCERS, kind))
    return refuseArchetypeVariant("sanitary", "kind", kind, SANITARY_PRODUCERS);
  return SANITARY_PRODUCERS[kind](params, seed);
}
