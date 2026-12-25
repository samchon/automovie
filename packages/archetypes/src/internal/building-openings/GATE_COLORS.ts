import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";

/** Authored colors of a gate; none was matched to a product. */
export const GATE_COLORS: Readonly<
  Record<AutoMovieArchetypeGate.Colored, string>
> = {
  cabinet: "#b9bec4",
  metal: "#55595f",
  wing: "#d6e6ef",
};
