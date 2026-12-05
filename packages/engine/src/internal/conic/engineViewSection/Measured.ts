import type { IAutoMovieViewSection } from "@automovie/interface";

/**
 * Measured source section.
 *
 * Inspection observations are attached only to public results.
 */
export type Measured = Pick<
  IAutoMovieViewSection.ISection,
  "box" | "shoulders" | "guides" | "conics" | "girth"
>;
