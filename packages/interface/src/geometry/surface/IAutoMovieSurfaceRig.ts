import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResolvedBone } from "../../pose/IAutoMovieResolvedBone";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieSubdivisionStencilTable } from "../mesh/IAutoMovieSubdivisionStencilTable";
import type { IAutoMovieSurfaceCage } from "./IAutoMovieSurfaceCage";
import type { IAutoMovieSurfaceConstruction } from "./IAutoMovieSurfaceConstruction";

/**
 * A surface network compiled at one tier for posing, from
 * `rigSurfaceNetwork`: the rest cage, and a per-pose update that
 * writes the posed cage's control positions into a caller buffer.
 *
 * Everything that does not depend on the pose is computed once when the rig
 * compiles: the cage's topology, UVs, coordinates and rings, every sample's
 * parameters and shape before the scale profile, Coons and bridge weights, the
 * limit-fit stencils and the rest volumes. `pose` then moves only what bones
 * move: spines, section planes, joint scales, curves, blends and the fit. It
 * allocates nothing; its only caches are the rig's own buffers, fixed in size
 * by the network and tier when the rig compiles and released with the rig, and
 * each sweep's row cache of `compileSweep`, which the rig fills while
 * compiling and `pose` does not touch.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieSurfaceRig {
  /**
   * The cage at rest: topology, UVs, coordinates, rings, targets and fitted
   * positions.
   */
  cage: IAutoMovieSurfaceCage;

  /**
   * Requested rest construction polylines, after the girth solve; empty when
   * not requested. These unfiltered generating curves stay at rest after pose
   * updates.
   */
  construction: readonly IAutoMovieSurfaceConstruction[];

  /**
   * The rest bones' names, in the order `pose` expects; empty for a rig without
   * bones.
   */
  bones: readonly AutoMovieHumanoidBone[];

  /**
   * Optional fixed-topology Catmull-Clark stencil table built once from the
   * network cage when `subdivisionLevel` is positive; evaluate it with the
   * posed cage positions through `evaluateSubdivisionStencilTable`.
   */
  subdivision?: IAutoMovieSubdivisionStencilTable;

  /**
   * What the last pose misses, such as the volume of a bent sweep. The pose is the
   * nearest one. Empty before the first pose; what the cage at rest misses stands
   * in the cage.
   */
  readonly findings: readonly IAutoMovieGeometryError[];

  /**
   * Write the posed cage's control positions.
   *
   * @param posed The rest bones in the same order, posed; ignored by a rig
   *   without bones
   * @param positions Receives the packed control positions,
   *   `cage.cage.positions.length` numbers, metres
   * @param targets Optionally receives the packed limit targets, the same
   *   length
   * @returns The largest distance between a fitted vertex's limit point and its
   *   target, metres; 0 without the fit
   * @throws Error when a buffer has the wrong length, the posed bones differ
   *   from the rest bones, or a sweep or curve refuses the pose
   */
  pose(
    posed: readonly IAutoMovieResolvedBone[],
    positions: Float64Array,
    targets?: Float64Array,
  ): number;
}
