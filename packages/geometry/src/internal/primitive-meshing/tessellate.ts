import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { box } from "./box";
import { cylinder } from "./cylinder";
import { roundCounts } from "./roundCounts";
import { sphere } from "./sphere";

/** Mesh a primitive shape within the deviation it states. */
export function tessellate(
  shape: IAutoMoviePrimitiveShape,
): IAutoMovieTessellation {
  switch (shape.type) {
    case "box":
      return box(shape.width, shape.height, shape.depth);
    case "plane":
      return box(shape.width, 0, shape.depth);
  }
  const { radius } = shape;
  const { sides, bands } = roundCounts(shape);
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
