
import { PRIMITIVE_RADIAL_SEGMENTS } from "../primitive-tessellation/PRIMITIVE_RADIAL_SEGMENTS";

/**
 * Apothem of the tessellator's unit radial polygon: the distance from its
 * centre to each side, cos(π / segments).
 */
export const RADIAL_APOTHEM: number = Math.cos(
  Math.PI / PRIMITIVE_RADIAL_SEGMENTS,
);
