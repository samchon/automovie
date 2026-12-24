import type {
  IAutoMoviePopulationLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

/**
 * For how many members a layout has a place of its own. A grid continues past
 * them. A route without length is one point, and one that is missing has none.
 */
export function populationRoom(
  layout: IAutoMoviePopulationLayout,
  routes: readonly IAutoMovieWorldRoute[],
): number {
  switch (layout.kind) {
    case "grid":
      return layout.rows * layout.columns * (layout.layers ?? 1);
    case "explicit":
      return layout.transforms.length;
    case "along-route": {
      const [first, ...rest] =
        routes.find(({ id }): boolean => id === layout.route)?.waypoints ?? [];
      if (first === undefined) return 0;
      return rest.some(({ x, z }): boolean => x !== first.x || z !== first.z)
        ? Infinity
        : 1;
    }
    case "wedge":
    case "arc":
    case "scatter":
      return Infinity;
  }
}
