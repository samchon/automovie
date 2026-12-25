import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";

/** One layout. Its sizes are estimates that an author can state over. */
export const SPIDER_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSpider.Dimension, number>
> = {
  length: 0.06,
  mass: 0.03,
};
