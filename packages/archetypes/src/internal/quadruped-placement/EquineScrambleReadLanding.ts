import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";

/**
 * Read one foothold's landing on the footing, refusing only when read.
 */
export type EquineScrambleReadLanding =
  () => ReturnType<AutoMovieArchetypeQuadrupedFooting.IPlan["landing"]>;
