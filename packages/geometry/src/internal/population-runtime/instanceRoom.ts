import type {
  IAutoMovieInstanceSetLayout,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

/**
 * How many members a layout has a place for. A route without length is one
 * point, and one that is missing has none.
 */
export function instanceRoom(
  layout: IAutoMovieInstanceSetLayout,
  route: IAutoMovieWorldRoute | null,
): number {
  switch (layout.kind) {
    case "grid":
      return layout.rows * layout.columns;
    case "lattice":
      return layout.rows * layout.columns * layout.layers;
    case "explicit":
      return layout.transforms.length;
    case "scatter":
      return Infinity;
    case "along-route": {
      const [first, ...rest] = route?.waypoints ?? [];
      if (first === undefined) return 0;
      return rest.some(({ x, z }): boolean => x !== first.x || z !== first.z)
        ? Infinity
        : 1;
    }
  }
}
