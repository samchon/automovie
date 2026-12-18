import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";

/**
 * Household scissors of eight inches overall (8 × 0.0254 m), the blades about
 * the front half. No source is read: every size here, the rings' bore, the
 * blades' opening and the mass are provisional construction estimates.
 */
export const SCISSORS_SIZE: Readonly<AutoMovieArchetypeScissors.ISize> = {
  length: 8 * 0.0254,
  blade: 0.1,
  ring: 0.022,
  opening: 30,
  mass: 0.08,
};
