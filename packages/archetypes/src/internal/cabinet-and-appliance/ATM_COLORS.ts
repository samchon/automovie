import type { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";

/** Authored colors of a cash machine; none was matched to a product. */
export const ATM_COLORS: Readonly<
  Record<AutoMovieArchetypeAtm.Colored, string>
> = {
  cabinet: "#b3202a",
  screen: "#1d2a38",
  fitting: "#55595f",
  key: "#c9ccd0",
  cancel: "#b3202a",
  clear: "#d8b23a",
  enter: "#4f9a5b",
  bezel: "#2c2f33",
};
