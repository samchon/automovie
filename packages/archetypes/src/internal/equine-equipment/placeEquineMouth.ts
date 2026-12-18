import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IEquineTackProps } from "./IEquineTackProps";

/** A place beside the corners of the mouth, `x` metres to the equid's left. */
export function placeEquineMouth(
  { d, body }: IEquineTackProps,
  x: number,
): IAutoMovieModelAnchor {
  return {
    part: "head",
    align: { y: "max" },
    axes: "model",
    offset: {
      x,
      y: sumArchetypeTerms([1, body.head.mouth, d.withersHeight]),
      z: sumArchetypeTerms([-1, body.head.mouth, d.withersHeight]),
    },
  };
}
