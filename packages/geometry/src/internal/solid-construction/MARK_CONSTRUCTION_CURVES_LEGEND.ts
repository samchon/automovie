import type { IAutoMovieConstructionCurve } from "@automovie/interface";

import type { IMarkConstructionCurvesLegendEntry } from "./IMarkConstructionCurvesLegendEntry";

/*
 * Legend text and colour of each curve kind, keyed so the compiler refuses a
 * kind without one.
 */
export const MARK_CONSTRUCTION_CURVES_LEGEND: Readonly<Record<IAutoMovieConstructionCurve.Kind, IMarkConstructionCurvesLegendEntry>> =
  {
    section: { label: "section curve", color: 0x59a0f4 },
    guide: { label: "guide curve", color: 0x59cb89 },
    axis: { label: "axis curve", color: 0x00e5ff },
  };
