import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { PLYO_BOX_UNITS } from "./PLYO_BOX_UNITS";
import { declarePlyoBox } from "./declarePlyoBox";

/** Declare a plyometric box. */
export function createPlyoBoxArchetype(
  params: AutoMovieArchetypePlyoBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlyoBox.Affordance,
  AutoMovieArchetypePlyoBox.Dimension
> {
  return declarePlyoBox({
    family: "plyoBox",
    units: PLYO_BOX_UNITS,
    seed,
    fixed: params,
    limits: authoredLimits(PLYO_BOX_UNITS, {
      width: "The box has a width.",
      height: "The box has a height to jump to.",
      depth: "The box has a depth.",
      mass: "The box has a weight.",
    }),
    choices: {
      kind: {
        value: params.kind ?? "wood",
        options: { wood: {} },
      },
    },
  }, params);
}
