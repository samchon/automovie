import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { furnitureOptions } from "../furniture-geometry/furnitureOptions";
import { BED_BANDS } from "./BED_BANDS";
import { BED_UNITS } from "./BED_UNITS";
import { MATTRESS_SIZES } from "./MATTRESS_SIZES";

const OPTIONS = furnitureOptions(BED_BANDS);

/** The dimensions of the bed family and a loose mattress's catalogue size. */
export function drawBed(
  kind: AutoMovieArchetypeBed.Kind,
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBed.Dimension> {
  const option = (
    of: AutoMovieArchetypeBed.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeBed.Dimension> => ({
    ...OPTIONS[of],
    ...(of === "mattress" ? { choices: { size: { value: params.size, options: MATTRESS_SIZES } } } : {}),
  });
  const { width, length, height, thickness, overallLength, overallWidth, litter, rail, gap, clearance, mass } = params;
  return {
    family: "bed",
    units: BED_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { width, length, height, thickness, overallLength, overallWidth, litter, rail, gap, clearance, mass },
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
