import type {
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { dressPopulationPoint } from "./dressPopulationPoint";
import { gridPlace } from "./gridPlace";
import { prepareCoursePoint } from "./prepareCoursePoint";
import { prepareGridMask } from "./prepareGridMask";
import { resolvePreparedScatter } from "./resolvePreparedScatter";

/** Prepare the places of one layout about its own origin. */
export function prepareLayoutPoint(
  population: IAutoMoviePopulationPlacement,
  layout: IAutoMoviePopulationLayout,
  prepared?: IPopulationPreparedLayouts,
): PopulationPointReader {
  const { seed } = population;
  switch (layout.kind) {
    case "grid": {
      const mask = prepareGridMask(layout, prepared);
      return (slot, ratios): IAutoMovieVector3 | null => {
        const index: number | undefined = mask === null ? slot : mask.at(slot);
        return index === undefined
          ? null
          : dressPopulationPoint(
              seed,
              slot,
              layout.dressing,
              gridPlace(layout, index),
              ratios,
            );
      };
    }
    case "path":
      return prepareCoursePoint(population, layout, prepared);
    case "scatter": {
      const scatter = resolvePreparedScatter(layout, seed, prepared);
      return (slot): IAutoMovieVector3 | null => scatter?.at(slot) ?? null;
    }
    case "explicit":
      return (slot): IAutoMovieVector3 | null =>
        layout.transforms[slot]?.translation ?? null;
  }
}
