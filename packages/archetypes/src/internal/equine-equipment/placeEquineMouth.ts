import type { IAutoMovieModelAnchor } from "@automovie/interface";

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
      y: body.head.mouth * d.withersHeight,
      z: -body.head.mouth * d.withersHeight,
    },
  };
}
