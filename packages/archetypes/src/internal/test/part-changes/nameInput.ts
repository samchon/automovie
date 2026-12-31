import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** The thing that a number gives, made from a dimension that the draw fixes at that number. */
export function nameInput(
  make: (size: IAutoMovieModelDeclaration.IBind<number, string>) => IAutoMoviePart,
  unit: AutoMovieModelUnit,
  value: number,
): IAutoMoviePartUse {
  return AutoMovieArchetypePart.use(make({ dimension: "chosen" }), {
    draw: { family: "chosenMeasure", units: { chosen: unit }, fixed: { chosen: value } },
  });
}
