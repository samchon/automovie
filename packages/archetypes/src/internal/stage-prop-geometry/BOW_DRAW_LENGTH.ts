import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

/**
 * The draw length each kind's draw force is stated at, metres, from the grip
 * to the drawn nock: the longbow approximations' read 30 in, the recurve
 * maker's 28 in rating draw, the horse bows' read 31 in.
 */
export const BOW_DRAW_LENGTH: Readonly<
  Record<Exclude<AutoMovieArchetypeBow.Kind, "crossbow">, number>
> = {
  longbow: 30 * AutoMovieArchetypeUnits.INCH,
  recurve: 28 * AutoMovieArchetypeUnits.INCH,
  horseBow: 31 * AutoMovieArchetypeUnits.INCH,
};
