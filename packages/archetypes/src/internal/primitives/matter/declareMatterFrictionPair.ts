import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/** One measured friction pair against another material. */
export function declareMatterFrictionPair(
  input: AutoMovieArchetypeMatter.IFrictionPairInput,
): AutoMovieArchetypeMatter.FrictionPair {
  return {
    against: input.against,
    static: input.static,
    kinetic: input.kinetic,
    source: input.source,
  };
}
