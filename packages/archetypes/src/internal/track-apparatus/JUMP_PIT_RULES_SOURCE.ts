import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The rules the pit's figures come from.
 */
export const JUMP_PIT_RULES_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Athletics Technical Rules (2020 edition)",
  address: "https://athletics.lv/file/download/61151",
  reads: "TR29.4 a take-off board 1.22 m long to 0.01 m, 0.20 m wide to 0.002 m and not more than 0.10 m deep; TR29.6 and TR29.7 a landing area 2.75 to 3 m wide, its sand level with the board; TR30.4 at least 10 m from the take-off line to its far end; TR30.5 the long jump's take-off line 1 to 3 m from its near end; TR31.3 and TR31.4 the triple jump's at least 21 m from its far end and at least 13 m for men and 11 m for women from its near end",
};
