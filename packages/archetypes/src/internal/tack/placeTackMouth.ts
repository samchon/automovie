import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";

import type { ITackWearer } from "./ITackWearer";

/** A place beside the corners of the mouth, `x` metres to the equid's left. */
export function placeTackMouth(
  d: Pick<ITackWearer, "body" | "withersHeight">,
  x: IAutoMovieModelDeclaration.IBind<number, string>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> {
  const mouth = MEASURE.times(d.body.head.mouth, d.withersHeight);
  return {
    part: "head",
    align: { y: "max" },
    axes: "model",
    offset: { x, y: mouth, z: MEASURE.times(-1, mouth) },
  };
}
