import type { ISurfaceGap as internalISurfaceGap } from "../internal/surface-gap/ISurfaceGap";
import type { ISurfaceGapBody as internalISurfaceGapBody } from "../internal/surface-gap/ISurfaceGapBody";
import type { ISurfaceGapPoints as internalISurfaceGapPoints } from "../internal/surface-gap/ISurfaceGapPoints";
import type { ISurfaceGapWorkspace as internalISurfaceGapWorkspace } from "../internal/surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGap as internalCreateSurfaceGap } from "../internal/surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace as internalCreateSurfaceGapWorkspace } from "../internal/surface-gap/createSurfaceGapWorkspace";
import { prepareSurfaceGap as internalPrepareSurfaceGap } from "../internal/surface-gap/prepareSurfaceGap";
import { readSurfaceGap as internalReadSurfaceGap } from "../internal/surface-gap/readSurfaceGap";

/**
 * How far two surfaces of any kind are apart, or how far they have to be moved out of each
 * other, with the place on each of them.
 */
export namespace AutoMovieGeometrySurfaceGapOperations {
  export type ISurfaceGap = internalISurfaceGap;
  export type ISurfaceGapBody = internalISurfaceGapBody;
  export type ISurfaceGapPoints = internalISurfaceGapPoints;
  export type ISurfaceGapWorkspace = internalISurfaceGapWorkspace;
  /** Create a record for {@link readSurfaceGap} to fill. */
  export const createSurfaceGap = internalCreateSurfaceGap;
  /** Create the buffers that readings between any of the given surfaces share. */
  export const createSurfaceGapWorkspace = internalCreateSurfaceGapWorkspace;
  /** Prepare a solid of a link, or a surface that points describe, once for all readings. */
  export const prepareSurfaceGap = internalPrepareSurfaceGap;
  /** Read the gap, both places and the normal at two placements. */
  export const readSurfaceGap = internalReadSurfaceGap;
}
