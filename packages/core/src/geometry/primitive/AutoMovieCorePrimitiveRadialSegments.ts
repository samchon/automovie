import { PRIMITIVE_RADIAL_SEGMENTS } from "../../internal/primitive-tessellation/PRIMITIVE_RADIAL_SEGMENTS";

/**
 * Sixteen angular segments define radial primitive tessellation and the polygon
 * apothem used by filled-column measurements. This immutable module scalar
 * takes no inputs and adds no per-model storage or recomputation.
 */
export const AutoMovieCorePrimitiveRadialSegments: number =
  PRIMITIVE_RADIAL_SEGMENTS;
