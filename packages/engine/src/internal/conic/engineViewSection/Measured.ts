import type { IAutoMovieViewSection } from "@automovie/interface";

/*
 * Internal measured source; inspection observations are attached only to public
 * results.
 */
export type Measured = Pick<
  IAutoMovieViewSection.ISection,
  "box" | "shoulders" | "guides" | "conics" | "girth"
>;
