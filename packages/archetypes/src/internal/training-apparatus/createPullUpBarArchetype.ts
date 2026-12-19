import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { PULL_UP_BAR_BANDS } from "./PULL_UP_BAR_BANDS";
import { PULL_UP_BAR_UNITS } from "./PULL_UP_BAR_UNITS";
import { declarePullUpBar } from "./declarePullUpBar";

/** Draw and compile a gym's pull-up bar or gymnastics' horizontal bar. */
export function createPullUpBarArchetype(
  params: AutoMovieArchetypePullUpBar.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePullUpBar.Affordance,
  AutoMovieArchetypePullUpBar.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypePullUpBar.Dimension,
    { kind: AutoMovieArchetypePullUpBar.Kind }
  >({
    family: "pullUpBar",
    units: PULL_UP_BAR_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          gym: { bands: PULL_UP_BAR_BANDS.gym },
          horizontalBar: { bands: PULL_UP_BAR_BANDS.horizontalBar },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePullUpBar(dimensions.value, params.id),
  );
}
