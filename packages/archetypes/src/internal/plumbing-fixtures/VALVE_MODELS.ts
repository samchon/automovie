import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";

/**
 * Gate valves by nominal size: the bore, the height when open and the handwheel.
 *
 * @reference NIBCO, F-617-ON class 125 iron gate valve,
 *   https://cdn.bath1.com/pdf/nibco/FT617ONBI.pdf: the 4 in and the 6 in valve,
 *   the handwheel being the drawing's dimension C.
 */
export const VALVE_MODELS: Readonly<
  Record<
    AutoMovieArchetypeValve.Model,
    Readonly<Partial<Record<AutoMovieArchetypeValve.Dimension, number>>>
  >
> = {
  "4in": { bore: 0.1, height: 0.61, wheel: 0.254 },
  "6in": { bore: 0.15, height: 0.789, wheel: 0.305 },
};
