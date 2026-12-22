import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { FURNITURE_FOOT } from "../furniture-geometry/FURNITURE_FOOT";
import { FURNITURE_LIP } from "../furniture-geometry/FURNITURE_LIP";
import { furnitureOptions } from "../furniture-geometry/furnitureOptions";
import { BED_BANDS } from "./BED_BANDS";
import { BED_UNITS } from "./BED_UNITS";
import { MATTRESS_SIZES } from "./MATTRESS_SIZES";

type Option = IAutoMovieModelOption<AutoMovieArchetypeBed.Dimension>;

const OPTIONS = furnitureOptions(BED_BANDS);

/** Least height of a raised base over its side boards, metres: authored. */
const BASE: number = 0.05;

/** The dimensions of the bed family and a loose mattress's catalogue size. */
export function drawBed(
  kind: AutoMovieArchetypeBed.Kind,
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBed.Dimension> {
  const option = (of: AutoMovieArchetypeBed.Kind): Option => ({
    ...OPTIONS[of],
    ...(of === "mattress"
      ? { choices: { size: { value: params.size, options: MATTRESS_SIZES } } }
      : {}),
  });
  const platform = (of: "single" | "double"): Option => ({
    ...OPTIONS[of],
    limits: { ...OPTIONS[of].limits, footHeight: FURNITURE_FOOT },
  });
  const {
    width,
    length,
    height,
    thickness,
    overallLength,
    overallWidth,
    litter,
    rail,
    gap,
    clearance,
    footHeight,
    mass,
  } = params;
  return {
    family: "bed",
    units: BED_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      width,
      length,
      height,
      thickness,
      overallLength,
      overallWidth,
      litter,
      rail,
      gap,
      clearance,
      footHeight,
      mass,
    },
    ...(footHeight === undefined
      ? {}
      : {
          constraints: [
            {
              terms: { height: 1, thickness: -1, footHeight: -1 },
              minimum: FURNITURE_LIP + BASE,
              reason: "The base keeps its depth between feet and mattress.",
            },
          ],
        }),
    choices: {
      kind: {
        value: kind,
        options: {
          single: platform("single"),
          double: platform("double"),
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
