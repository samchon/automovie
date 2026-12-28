import type {
  IAutoMoviePopulationLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import type { IPopulationCourse } from "../population-formation/IPopulationCourse";
import type { IPopulationPreparedLayouts } from "../population-formation/IPopulationPreparedLayouts";
import { courseRoom } from "../population-formation/courseRoom";
import { gridPlaces } from "../population-formation/gridPlaces";
import { populationCourse } from "../population-formation/populationCourse";
import { prepareScatter } from "../population-formation/prepareScatter";
import { strewPlace } from "../population-formation/strewPlace";

/**
 * For how many members a layout has a place of its own. A grid without an outline
 * continues past them. A course without length is one point, and a route that is
 * missing and a region without extent have none.
 */
export function populationRoom(
  layout: IAutoMoviePopulationLayout,
  routes: readonly IAutoMovieWorldRoute[],
  prepared?: IPopulationPreparedLayouts,
  seed?: number,
): number {
  switch (layout.kind) {
    case "grid": {
      let places: number[] | null;
      if (prepared !== undefined && prepared.grids.has(layout)) {
        places = prepared.grids.get(layout)!;
      } else {
        places = gridPlaces(layout);
        prepared?.grids.set(layout, places);
      }
      return (
        places?.length ??
        layout.rows * layout.columns * (layout.layers ?? 1)
      );
    }
    case "explicit":
      return layout.transforms.length;
    case "path": {
      // The length is the same in every frame.
      const course: IPopulationCourse | null = populationCourse(
        layout.along,
        routes,
        ({ x, z }) => ({ x, y: 0, z }),
      );
      return course === null ? 0 : courseRoom(layout, course);
    }
    case "scatter": {
      if (prepared !== undefined && seed !== undefined) {
        const cached = prepared.scatters.get(layout);
        const scatter =
          cached !== undefined && cached.seed === seed
            ? cached.scatter
            : prepareScatter(layout, seed);
        if (cached === undefined) prepared.scatters.set(layout, { seed, scatter });
        return scatter === null ? 0 : Infinity;
      }
      return strewPlace(layout.over) === null ? 0 : Infinity;
    }
  }
}
