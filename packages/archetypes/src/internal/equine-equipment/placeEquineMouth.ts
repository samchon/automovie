import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { IEquineTackProps } from "./IEquineTackProps";

/** A place beside the corners of the mouth, `x` metres to the equid's left. */
export function placeEquineMouth(
  d: IEquineTackProps,
  x: IAutoMovieModelDeclaration.IBind<number, string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> {
  const mouth = d.body.head.mouth * d.withersHeight;
  return {
    part: "head",
    align: { y: "max" },
    axes: "model",
    offset: { x, y: mouth, z: -mouth },
  };
}
