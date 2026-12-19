import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { SCENIC_STANDARD_BANDS } from "./SCENIC_STANDARD_BANDS";
import { SCENIC_STANDARD_UNITS } from "./SCENIC_STANDARD_UNITS";
import { declareScenicStandard } from "./declareScenicStandard";

/** Draw and compile a carried standard of one silhouette. */
export function createScenicStandardArchetype(
  params: AutoMovieArchetypeScenicStandard.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeScenicStandard.Affordance,
  AutoMovieArchetypeScenicStandard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeScenicStandard.Dimension,
    { kind: AutoMovieArchetypeScenicStandard.Kind }
  >({
    family: "scenicStandard",
    units: SCENIC_STANDARD_UNITS,
    seed,
    fixed: params,
    bands: SCENIC_STANDARD_BANDS,
    choices: {
      kind: { value: params.kind, options: { banner: {}, roundel: {} } },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareScenicStandard(dimensions.value, params.id),
  );
}
