import { admit as internalAdmit } from "../internal/loft/engineLoftSectionBoundary/admit";
import { create as internalCreate } from "../internal/loft/engineLoftSectionBoundary/create";
import { read as internalRead } from "../internal/loft/engineLoftSectionBoundary/read";
import { transform as internalTransform } from "../internal/loft/engineLoftSectionBoundary/transform";

/** Shared loft section boundary operations. */
export namespace AutoMovieGeometryLoftSectionBoundaryOperations {
  export const admit = internalAdmit;
  export const create = internalCreate;
  export const read = internalRead;
  export const transform = internalTransform;
}
