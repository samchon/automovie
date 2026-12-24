import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";

/** Authored colors of the spider, which its author may replace. */
export const SPIDER_COLORS: Readonly<
  Record<AutoMovieArchetypeSpider.Colored, string>
> = {
  foreBody: "#4a3528",
  abdomen: "#4a3528",
  legs: "#4a3528",
};
