import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";

/**
 * Times the cloth goes round the neck in each worn drape, authored from how each
 * is laid.
 *
 * An open scarf passes the nape and leaves a sixth of the circle clear in front.
 * A single loop adds one whole wrap to that. A Paris knot is folded in half, and
 * both halves go once round.
 */
export const SCARF_TURNS: Readonly<
  Record<Exclude<AutoMovieArchetypeScarf.Drape, "flat">, number>
> = { drapedOpen: 5 / 6, singleLoop: 11 / 6, parisKnot: 2 };
