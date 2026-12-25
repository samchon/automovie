import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";

/**
 * Degrees the cloth goes round the neck in each worn drape where the author
 * states none, estimated from how each is laid.
 *
 * An open scarf passes the nape and leaves a sixth of the circle clear in front.
 * A single loop adds one whole wrap to that. A Paris knot is folded in half, and
 * both halves go once round.
 */
export const SCARF_TURNS: Readonly<
  Record<Exclude<AutoMovieArchetypeScarf.Drape, "flat">, number>
> = { drapedOpen: 300, singleLoop: 660, parisKnot: 720 };
