import type { IAutoMovieModelCouplingFormula } from "@automovie/interface";

import { modelArithmetic } from "../model-draw/modelArithmetic";
import { modelFunction } from "../model-draw/modelFunction";

/** The value of a formula at one value of its leader. One that has none there is told. */
export function readFormula(
  term: IAutoMovieModelCouplingFormula.ITerm,
  leader: number,
): number {
  if (typeof term === "number") return term;
  if (term === "leader") return leader;
  // A repeat has put the number of each copy in its place.
  if (term === "copy") return 0;
  if ("of" in term)
    return modelFunction(term.type, { value: readFormula(term.of, leader) }).value;
  return modelArithmetic(
    {
      operator: term.type,
      left: readFormula(term.left, leader),
      right: readFormula(term.right, leader),
    },
    (): never => {
      throw new RangeError("A formula reads its leader and numbers alone");
    },
  ).value;
}
