import type { IAutoMovieModelShape } from "@automovie/interface";

/**
 * The shape that a cover of one thickness leaves outside, or `null` for a shape that has no
 * such outside.
 *
 * A cylinder and a tube are covered around their axis and stay open at their ends.
 */
export function coverShape(
  shape: IAutoMovieModelShape,
  thickness: number,
): IAutoMovieModelShape | null {
  switch (shape.type) {
    case "box":
      return {
        ...shape,
        width: shape.width + 2 * thickness,
        height: shape.height + 2 * thickness,
        depth: shape.depth + 2 * thickness,
      };
    case "sphere":
    case "capsule":
    case "cylinder":
      return { ...shape, radius: shape.radius + thickness };
    case "tube":
      return {
        ...shape,
        stations: shape.stations.map((station) => ({
          ...station,
          outer: station.outer + thickness,
        })),
      };
    case "assembly":
    case "bar":
    case "blade":
    case "cone":
    case "convex":
    case "dome":
    case "drape":
    case "ellipsoid":
    case "extrusion":
    case "loft":
    case "mesh":
    case "oval":
    case "path":
    case "pattern":
    case "plate":
    case "revolution":
    case "ring":
    case "sheet":
    case "skin":
    case "stone":
    case "strap":
    case "strut":
    case "torus":
      return null;
  }
}
