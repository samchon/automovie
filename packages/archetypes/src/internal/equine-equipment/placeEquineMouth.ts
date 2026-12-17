import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IEquineTackProps } from "./IEquineTackProps";

/** A place beside the corners of the mouth, `x` metres to the equid's left. */
export function placeEquineMouth(
  { d, body }: IEquineTackProps,
  x: number,
): IAutoMovieModelAnchor {
  const mouth: number = body.head.mouth * d.withersHeight;
  return {
    part: "head",
    align: { y: "max" },
    axes: "model",
    offset: { x, y: mouth, z: -mouth },
  };
}
