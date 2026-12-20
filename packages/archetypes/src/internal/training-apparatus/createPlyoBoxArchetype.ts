import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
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
  // The training cases specify the 20–30 inch class. This is a design limit,
  // not a distribution of manufactured sizes.
  const side = {
    required: true, minimum: 20 * AutoMovieArchetypeUnits.INCH, maximum: 30 * AutoMovieArchetypeUnits.INCH,
    unit: "m", source: "20–30 inch training box design envelope.",
  } as const;
  return declarePlyoBox({
    family: "plyoBox",
    units: PLYO_BOX_UNITS,
    seed,
    fixed: { width: params.width, height: params.height, depth: params.depth, mass: params.mass },
    limits: {
      width: side, height: side, depth: side,
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed box." },
    },
    choices: {
      kind: {
        value: params.kind ?? "wood",
        options: { wood: {} },
      },
    },
  }, params);
}
