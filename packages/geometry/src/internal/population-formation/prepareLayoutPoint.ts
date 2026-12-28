import type {
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { dressPopulationPoint } from "./dressPopulationPoint";
import { gridPlace } from "./gridPlace";
import { gridPlaces } from "./gridPlaces";
import { prepareCoursePoint } from "./prepareCoursePoint";
import { prepareScatter } from "./prepareScatter";

/** Prepare the places of one layout about its own origin. */
export function prepareLayoutPoint(
  population: IAutoMoviePopulationPlacement,
  layout: IAutoMoviePopulationLayout,
  prepared?: IPopulationPreparedLayouts,
): PopulationPointReader {
  const { seed } = population;
  switch (layout.kind) {
    case "grid": {
      let places: number[] | null;
      if (prepared !== undefined && prepared.grids.has(layout)) {
        places = prepared.grids.get(layout)!;
      } else {
        places = gridPlaces(layout);
        prepared?.grids.set(layout, places);
      }
      return (slot, ratios): IAutoMovieVector3 | null => {
        const index: number | undefined = places === null ? slot : places[slot];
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
      return prepareCoursePoint(population, layout);
    case "scatter": {
      const cached = prepared?.scatters.get(layout);
      const scatter =
        cached !== undefined && cached.seed === seed
          ? cached.scatter
          : prepareScatter(layout, seed);
      if (prepared !== undefined && cached === undefined)
        prepared.scatters.set(layout, { seed, scatter });
      return (slot): IAutoMovieVector3 | null => scatter?.at(slot) ?? null;
    }
    case "explicit":
      return (slot): IAutoMovieVector3 | null =>
        layout.transforms[slot]?.translation ?? null;
  }
}
