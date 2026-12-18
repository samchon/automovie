import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { POLEARM_BANDS } from "./POLEARM_BANDS";
import { POLEARM_MODELS } from "./POLEARM_MODELS";
import { POLEARM_UNITS } from "./POLEARM_UNITS";
import { declarePolearm } from "./declarePolearm";

/** Draw and compile a staff, a spear with a catalogued head or a lance. */
export function createPolearmArchetype(
  params: AutoMovieArchetypePolearm.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePolearm.Affordance,
  AutoMovieArchetypePolearm.Dimension
> {
  const heads = POLEARM_MODELS.spear!;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "polearm",
    units: POLEARM_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          staff: { bands: POLEARM_BANDS.staff },
          spear: {
            bands: POLEARM_BANDS.spear,
            choices: {
              model: {
                value: params.model,
                options: {
                  met1989: { figures: heads.met1989 },
                  walesIron: { figures: heads.walesIron },
                },
              },
            },
          },
          lance: { bands: POLEARM_BANDS.lance },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declarePolearm(dimensions.value, params));
}
