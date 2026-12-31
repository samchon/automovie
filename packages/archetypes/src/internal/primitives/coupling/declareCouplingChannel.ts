import type { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";

/** Return one authored rig channel with its unit, range, rest and optional limits unchanged. */
export function declareCouplingChannel(
  input: AutoMovieArchetypeCoupling.IChannel,
): AutoMovieArchetypeCoupling.IChannel {
  return input;
}
