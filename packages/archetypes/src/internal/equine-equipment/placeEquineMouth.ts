import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IEquineTackProps } from "./IEquineTackProps";

/** A place beside the corners of the mouth, `x` metres to the equid's left. */
export function placeEquineMouth(
  { d, body }: IEquineTackProps,
  x: number,
): IAutoMovieModelAnchor {
  const mouth = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { mouth: 1, withersHeight: 1 } }] },
      { mouth: body.head.mouth, withersHeight: d.withersHeight },
    );
  return {
    part: "head",
    align: { y: "max" },
    axes: "model",
    offset: { x, y: mouth(1), z: mouth(-1) },
  };
}
