import { AutoMovieCoreGarmentEquilibrium } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import type { ISkirtPlane } from "./ISkirtPlane";
import type { ISkirtPrediction } from "./ISkirtPrediction";
import type { ISkirtRefresh } from "./ISkirtRefresh";
import type { ISkirtRest } from "./ISkirtRest";
import type { ISkirtRestart } from "./ISkirtRestart";
import { inspectSkirt } from "./inspectSkirt";
import { prepareSkirtContact } from "./prepareSkirtContact";
import { skirtGap } from "./skirtGap";

/** Only the legacy spring model needs the radial guard and per-corner support planes. */
export function equilibrateSkirt(
  cut: Skirt.ICut,
  support: Skirt.ISupport,
  settings: ISkirtEnergy,
  p: Float64Array,
  columns: number,
  planes: readonly ISkirtPlane[],
  guard: number,
  loads?: Float64Array,
  prediction?: ISkirtPrediction,
): Skirt.Result<ISkirtRefresh | ISkirtRest | ISkirtRestart> {
  return AutoMovieCoreGarmentEquilibrium.solve(
    cut.topology,
    cut.drops.at(-1)!,
    support.waist,
    support.clearance,
    settings,
    p,
    columns,
    planes,
    guard,
    loads,
    prediction,
    {
      project: planes[0]?.weights
        ? undefined
        : prepareSkirtContact(
            cut.topology.masses.length,
            columns,
            planes,
            support.clearance,
            guard,
          ),
      inspect: (next) => inspectSkirt(cut.topology, next),
      gap: (next) => skirtGap(planes, next),
    },
  );
}
