import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { PLYO_BOX_BANDS } from "./PLYO_BOX_BANDS";
import { PLYO_BOX_UNITS } from "./PLYO_BOX_UNITS";
import { declarePlyoBox } from "./declarePlyoBox";

/** Draw and compile a plyometric box. */
export function createPlyoBoxArchetype(
  params: AutoMovieArchetypePlyoBox.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePlyoBox.Affordance,
  AutoMovieArchetypePlyoBox.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypePlyoBox.Dimension,
    { kind: AutoMovieArchetypePlyoBox.Kind }
  >({
    family: "plyoBox",
    units: PLYO_BOX_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "wood",
        options: { wood: { bands: PLYO_BOX_BANDS.wood } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePlyoBox(dimensions.value, params.id),
  );
}
