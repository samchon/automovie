import type { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

/** A custom substance statement, with absent measurements left unknown. */
export function declareMatterSubstance(input: AutoMovieArchetypeMatter.Substance): AutoMovieArchetypeMatter.Substance {
  return input;
}
