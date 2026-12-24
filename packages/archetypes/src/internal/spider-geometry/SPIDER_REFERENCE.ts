import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";

/** An authored layout; no specimen was measured, and every value is a choice that its author may replace. */
export const SPIDER_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSpider.Dimension, number>
> = {
  length: 0.06,
  mass: 0.03,
};
