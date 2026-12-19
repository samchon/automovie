import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { BED_BANDS } from "./BED_BANDS";
import { BED_UNITS } from "./BED_UNITS";
import { MATTRESS_SIZES } from "./MATTRESS_SIZES";

/** The dimensions of the bed family and a loose mattress's catalogue size. */
export function drawBed(
  kind: AutoMovieArchetypeBed.Kind,
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeBed.Dimension,
  { kind: AutoMovieArchetypeBed.Kind; size?: AutoMovieArchetypeBed.Mattress }
> {
  const option = (
    of: AutoMovieArchetypeBed.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeBed.Dimension> => ({
    bands: BED_BANDS[of],
    choices: {
      size: {
        value: params.size,
        options: of === "mattress" ? MATTRESS_SIZES : {},
      },
    },
  });
  return {
    family: "bed",
    units: BED_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          single: option("single"),
          double: option("double"),
          mattress: option("mattress"),
          hospital: option("hospital"),
          gurney: option("gurney"),
          crib: option("crib"),
          bunk: option("bunk"),
        },
      },
    },
  };
}
