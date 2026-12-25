import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * White oak's size at maturity, read in the USDA silvics manual.
 */
export const TREE_SILVICS: IAutoMovieModelSource = {
  type: "web",
  title: "USDA Forest Service, Silvics of North America, white oak (Quercus alba)",
  address: "https://research.fs.usda.gov/silvics/white-oak",
  reads: '"often 24 to 30 m (80 to 100 ft) in height and 91 to 122 cm (36 to 48 in) in d.b.h."',
};
