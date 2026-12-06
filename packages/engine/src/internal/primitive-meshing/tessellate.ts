import type { IAutoMoviePrimitiveShape, IAutoMovieTessellation } from "@automovie/interface";
import { PRIMITIVE_RADIAL_SEGMENTS } from "../primitive-tessellation/PRIMITIVE_RADIAL_SEGMENTS";
import { PRIMITIVE_SPHERE_RINGS } from "../primitive-tessellation/PRIMITIVE_SPHERE_RINGS";
import { box } from "./box";
import { cylinder } from "./cylinder";
import { sphere } from "./sphere";

export function tessellate(
  shape: IAutoMoviePrimitiveShape,
): IAutoMovieTessellation {
  switch (shape.type) {
    case "box":
      return box(shape.width, shape.height, shape.depth);
    case "plane":
      return box(shape.width, 0, shape.depth);
    case "sphere":
      return sphere(
        shape.radius,
        PRIMITIVE_RADIAL_SEGMENTS,
        PRIMITIVE_SPHERE_RINGS,
      );
    case "cylinder":
      return cylinder(
        shape.radius,
        shape.radius,
        shape.height,
        PRIMITIVE_RADIAL_SEGMENTS,
      );
    case "cone":
      return cylinder(
        shape.radius,
        0,
        shape.height,
        PRIMITIVE_RADIAL_SEGMENTS,
      );
    case "capsule":
      return sphere(
        shape.radius,
        PRIMITIVE_RADIAL_SEGMENTS,
        PRIMITIVE_SPHERE_RINGS,
        shape.height,
      );
  }
}
