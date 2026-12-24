import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { box } from "./box";
import { cylinder } from "./cylinder";
import { roundCounts } from "./roundCounts";
import { sphere } from "./sphere";

/**
 * Mesh a primitive shape within the deviation it states.
 *
 * @param like A shape of the same type from which it takes the number of sides and bands, so
 *   that both have the same points in the same order.
 */
export function tessellate(
  shape: IAutoMoviePrimitiveShape,
  like: IAutoMoviePrimitiveShape = shape,
): IAutoMovieTessellation {
  if (shape.type === "box") return box(shape.width, shape.height, shape.depth);
  if (shape.type === "plane") return box(shape.width, 0, shape.depth);
  const { radius } = shape;
  const { sides, bands } = roundCounts("radius" in like ? like : shape);
  switch (shape.type) {
    case "sphere":
      return sphere(radius, sides, bands);
    case "cylinder":
      return cylinder(radius, radius, shape.height, sides);
    case "cone":
      return cylinder(radius, 0, shape.height, sides);
    case "capsule":
      return sphere(radius, sides, bands, shape.height);
  }
}
