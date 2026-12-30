import type {
  IAutoMoviePopulationLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import type { IPopulationCourse } from "../population-formation/IPopulationCourse";
import type { IPopulationPreparedLayouts } from "../population-formation/IPopulationPreparedLayouts";
import { courseRoom } from "../population-formation/courseRoom";
import { populationCourse } from "../population-formation/populationCourse";
import { prepareGridMask } from "../population-formation/prepareGridMask";
import { resolveScatterPlace } from "../population-formation/resolveScatterPlace";

/**
 * For how many members a layout has a place of its own. A grid without an outline
 * continues past them. A course without length is one point, and a route that is
 * missing and a region without extent have none.
 */
export function populationRoom(
  layout: IAutoMoviePopulationLayout,
  routes: readonly IAutoMovieWorldRoute[],
  prepared?: IPopulationPreparedLayouts,
): number {
  switch (layout.kind) {
    case "grid": {
      return (
        prepareGridMask(layout, prepared)?.count ??
        layout.rows * layout.columns * (layout.layers ?? 1)
      );
    }
    case "explicit":
      return layout.transforms.length;
    case "path": {
      const course: IPopulationCourse | null = prepared?.course === undefined
        ? populationCourse(layout.along, routes, ({ x, z }) => ({ x, y: 0, z }))
        : prepared.course(layout.along);
      return course === null ? 0 : courseRoom(layout, course);
    }
    case "scatter":
      return resolveScatterPlace(layout, prepared) === null ? 0 : Infinity;
  }
}
