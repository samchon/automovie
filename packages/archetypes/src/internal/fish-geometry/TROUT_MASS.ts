import type { IAutoMovieModelLaw } from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";

/**
 * Mass of a rainbow trout by its total length: `0.00933 * L ^ 3.03` grams with `L` in
 * centimetres. The population that it stands for is 10 to 15 inches long.
 *
 * @reference [FishBase, Oncorhynchus mykiss](https://www.fishbase.org/summary/239):
 *   Bayesian length-weight estimate, Ref. 93245.
 * @reference [Missouri Department of Conservation, rainbow trout](https://mdc.mo.gov/discover-nature/field-guide/rainbow-trout):
 *   length range for rainbow trout.
 */
export const TROUT_MASS: IAutoMovieModelLaw<AutoMovieArchetypeFish.Dimension> = {
  source: "FishBase.OncorhynchusMykiss.totalLengthWeight",
  inputs: [{ dimension: "length", unit: "m", minimum: 0.254, maximum: 0.381 }],
  value: {
    operator: "*",
    left: { operator: "/", left: 0.00933, right: 1000 },
    right: {
      operator: "^",
      left: { operator: "*", left: 100, right: { dimension: "length" } },
      right: 3.03,
    },
  },
  unit: "kg",
};
