import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/** A sourced lower mass bound in kilograms. */
export function declareMatterMassBound(input: AutoMovieArchetypeMatter.IMassBoundInput): AutoMovieArchetypeMatter.MassBound {
  return {
    type: "bound-mass" as const,
    minimum: input.minimum,
    source: input.source,
  };
}
