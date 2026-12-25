import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";

/** One authored bridge before a gate, for a cart or two people abreast. It was not measured. */
export const DRAWBRIDGE_REFERENCE: Readonly<
  Record<Exclude<AutoMovieArchetypeDrawbridge.Dimension, "beamDepth">, number>
> = { length: 4, width: 2.6, plank: 0.06, beam: 0.2, pin: 0.14, raise: 85 };
