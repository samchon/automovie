import type { AutoMovieArchetypeShowcase } from "../../../templates/furniture/AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const SHOWCASE_REFERENCE: Readonly<Record<Exclude<AutoMovieArchetypeShowcase.Dimension, "length" | "mass">, number>> = {
  height: 38 * AutoMovieArchetypeUnits.INCH,
  depth: 20 * AutoMovieArchetypeUnits.INCH,
  base: 0.1,
  post: 0.025,
  glass: 0.006,
  shelfDepth: 0.35,
  overlap: 0.05,
  trackGap: 0.004,
  slotWidth: 0.02,
  slotHeight: 0.08,
  slotInset: 0.03,
};
