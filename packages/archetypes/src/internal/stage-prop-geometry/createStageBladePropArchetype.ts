import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { STAGE_BLADE_LENGTH } from "./STAGE_BLADE_LENGTH";
import { STAGE_BLADE_LENGTHS } from "./STAGE_BLADE_LENGTHS";
import { STAGE_BLADE_UNITS } from "./STAGE_BLADE_UNITS";
import { declareStageBladeProp } from "./declareStageBladeProp";

/** Draw and compile one padded blade, at its silhouette's own length by default. */
export function createStageBladePropArchetype(
  params: AutoMovieArchetypeStageBladeProp.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageBladeProp.Affordance,
  AutoMovieArchetypeStageBladeProp.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeStageBladeProp.Dimension,
    { kind: AutoMovieArchetypeStageBladeProp.Kind }
  >({
    family: "stageBladeProp",
    units: STAGE_BLADE_UNITS,
    seed,
    fixed: { length: params.length ?? STAGE_BLADE_LENGTHS[params.kind] },
    bands: { length: STAGE_BLADE_LENGTH },
    choices: {
      kind: {
        value: params.kind,
        options: { foil: {}, epee: {}, sabre: {}, shinai: {}, longsword: {} },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageBladeProp(dimensions.value, params.id),
  );
}
