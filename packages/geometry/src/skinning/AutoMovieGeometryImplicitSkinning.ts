import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type * as iBatchMap from "../internal/implicit-surface/IBatchMap";
import type { IImplicitInBetweenSample } from "../internal/implicit-surface/IImplicitInBetweenSample";
import type { IImplicitInBetweenSpec } from "../internal/implicit-surface/IImplicitInBetweenSpec";
import type { IImplicitInBetweenWaveRequest } from "../internal/implicit-surface/IImplicitInBetweenWaveRequest";
import type { IImplicitRegionIndex } from "../internal/implicit-surface/IImplicitRegionIndex";
import type { IImplicitRegionIndexInput } from "../internal/implicit-surface/IImplicitRegionIndexInput";
import type { IImplicitWorkRange } from "../internal/implicit-surface/IImplicitWorkRange";
import { bakeImplicitInBetweens } from "../internal/implicit-surface/bakeImplicitInBetweens";
import { bakeImplicitInBetweensBatch } from "../internal/implicit-surface/bakeImplicitInBetweensBatch";
import { fitImplicitRegion } from "../internal/implicit-surface/fitImplicitRegion";
import { measureImplicitRegion } from "../internal/implicit-surface/measureImplicitRegion";
import { partitionImplicitRange } from "../internal/implicit-surface/partitionImplicitRange";
import { prepareImplicitContact } from "../internal/implicit-surface/prepareImplicitContact";
import { prepareImplicitRegionIndex } from "../internal/implicit-surface/prepareImplicitRegionIndex";
import * as prepareMeshContactModule from "../internal/implicit-surface/prepareMeshContact";
import type { ISkinMiss } from "../internal/skinning/ISkinMiss";

/**
 * Implicit skinning's contact (Vaillant et al. 2013): fields fitted to a
 * skin's regions at rest, ridden by their bones, push the skinned vertices
 * one region's field invades out onto the crease where the regions meet.
 */
export namespace AutoMovieGeometryImplicitSkinning {
  /**
   * Fit one region's compactly supported Hermite radial basis function field
   * to its rest vertices: `samples` vertices spread by farthest-point
   * sampling, and, for a region a bone segment carries, each segment end that
   * is a joint with a neighbouring region culled and closed (Vaillant et al.
   * 2013, section 4.1).
   *
   * @param positions Rest positions, `[x, y, z, ...]`, metres.
   * @param normals Rest unit vertex normals, laid out as `positions`.
   * @param vertices The region's vertices.
   * @param segment The carrying bone segment `[x0, y0, z0, x1, y1, z1]`, or
   *   null for a closed part.
   * @param joined Whether the segment's start and end are joints with a
   *   neighbouring region.
   * @param samples How many vertices to sample.
   * @param cut Share of the segment that is cut off at a joined end. Without
   *   it the region ends at the joint itself. The paper takes 0.05.
   * @returns The field, or null when too few vertices remain or the fit is
   *   singular.
   */
  export function fitRegion(
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
    vertices: ArrayLike<number>,
    segment: ArrayLike<number> | null,
    joined: readonly [boolean, boolean],
    samples: number,
    cut?: number,
  ): IAutoMovieImplicitRegion | null {
    return fitImplicitRegion(
      positions,
      normals,
      vertices,
      segment,
      joined,
      samples,
      cut,
    );
  }

  /**
   * Measure how far a fitted region stands off its skin.
   *
   * Follow the gradient of the field from each requested vertex toward a zero.
   * This estimates the deviation at those vertices only. The zero reached can
   * differ from the nearest one. The result cannot certify a continuous surface.
   *
   * @param region The region as `fitRegion` returned it.
   * @param positions Rest positions, `[x, y, z, ...]`, metres.
   * @param vertices The vertices to measure.
   * @returns The greatest estimated distance in metres, or `Infinity` on a failed walk.
   */
  export function measureRegion(
    region: IAutoMovieImplicitRegion,
    positions: ArrayLike<number>,
    vertices: ArrayLike<number>,
  ): number {
    return measureImplicitRegion(region, positions, vertices);
  }

  /**
   * Prepare the contact projection over fitted regions.
   *
   * Each region's field rides its carrier bone rigidly from rest. Per pose,
   * for each listed region pair whose posed field bounds overlap, a vertex of
   * either region inside the other's bounds that the other's field invades
   * moves by Newton steps onto the crease of the two fields, measured against
   * its own field's value at rest, so a vertex no other field invades stays
   * where skinning put it before smoothing. Each side aims for `clearance`
   * short of the crease. Indexed pushes are held back where they would reverse
   * a face of the posed regions, including faces across their joins. A remaining
   * shortfall above the field deviation is reported. The result depends on the pose alone.
   *
   * @param input.carriers Each region's carrier, as an index into the rest
   *   and posed bone lists.
   * @param input.vertexRegions Each vertex's region, or -1.
   * @param input.pairs The region pairs whose contact is resolved.
   * @param input.clearance Each side's gap to the crease, metres.
   * @returns The projection of posed positions under posed bones: the moved
   *   vertices in increasing order and their posed displacements.
   */
  export function prepareContact(
    input: IContactInput,
    index?: IRegionIndex,
  ): IProjectContact {
    return prepareImplicitContact(input, index);
  }

  /** Model-space fields, their carriers and the pairs to separate. */
  export interface IContactInput {
    regions: readonly IAutoMovieImplicitRegion[];
    carriers: ArrayLike<number>;
    restBones: readonly IAutoMovieResolvedBone[];
    restPositions: ArrayLike<number>;
    vertexRegions: ArrayLike<number>;
    pairs: readonly (readonly [number, number])[];
    clearance: number;
    /** Optional triangle indices for exact posed pseudonormal entry tests. */
    indices?: ArrayLike<number> | null;
    /** Optional rest outward vertex normals for triangle orientation voting. */
    restNormals?: ArrayLike<number> | null;
    /** Permitted deviation of the sampled fields, metres, as {@link IRegionIndexInput} states it. */
    deviation?: number;
  }

  /** Project a posed surface onto the creases of overlapping field pairs. */
  export interface IProjectContact {
    (
      posedBones: readonly IAutoMovieResolvedBone[],
      positions: ArrayLike<number>,
    ): IProjection;
  }

  /** Sparse shifts of a posed surface, ordered by source index. */
  export interface IProjection {
    vertices: Int32Array;
    shifts: Float64Array;
    /**
     * Greatest distance, metres, by which a vertex stays short of its push. The whole push would
     * turn a face over, or no way leads out of the other region, where the depth that is left
     * counts. `Infinity` where that depth cannot be told. Absent up to the deviation of the
     * sampled fields.
     */
    short?: number;
  }

  /**
   * Prepare the driven surface's strain or contact projection.
   *
   * Strain uses the driven surface. Add the remaining expression before
   * projecting contact. Bind a complete reader for posed positions or
   * request sparse offsets for a draw or a corrective bake. Where the
   * skinning map at a moved vertex has no inverse, its rest offset is
   * the shortest that comes nearest to the shift, and `missed` counts it.
   *
   * @returns The shared region data and a factory for independent poses.
   */
  export function prepareMeshContact(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    options?: {
      /** Shared mesh index reused across preparations over one mesh. */
      index?: IRegionIndex;
      /**
       * Skip scattering morph targets into per-region pieces, for poses that
       * leave every target at rest. A pose in contact with a nonzero target
       * weight is refused with a `RangeError`.
       */
      skipTargets?: boolean;
    },
  ): IMeshContact {
    return prepareMeshContactModule.prepareMeshContact(mesh, rest, options);
  }

  /**
   * Prepare the pair-independent region queries of one mesh once, to share
   * across several `prepareMeshContact` preparations over it.
   *
   * Rest fields, watertight surfaces, region triangles, the vertex weld and
   * seam geodesics are pure functions of the mesh, filled lazily on first
   * demand, so sharing the index computes each once with bit-identical
   * results instead of rescanning the triangle buffer per preparation.
   */
  export function prepareRegionIndex(input: IRegionIndexInput): IRegionIndex {
    return prepareImplicitRegionIndex(input);
  }

  /** Shared pair-independent region queries of one mesh. */
  export type IRegionIndex = IImplicitRegionIndex;

  /** Model-space input the shared region index indexes. */
  export type IRegionIndexInput = IImplicitRegionIndexInput;

  /** Map independent samples to results in input order. */
  export type IBatchMap = iBatchMap.IBatchMap;

  /** Contiguous half-open slice `[start, end)` inside `[0, count)`. */
  export type IWorkRange = IImplicitWorkRange;

  /** Angle domain and stopping budget of one adaptive in-between bake. */
  export type IInBetweenSpec = IImplicitInBetweenSpec;

  /** One sampled angle and its strictly increasing sparse displacements. */
  export type IInBetweenSample = IImplicitInBetweenSample;

  /** One angle evaluation requested by a wave of `bakeInBetweensBatch`. */
  export type IInBetweenWaveRequest = IImplicitInBetweenWaveRequest;

  /**
   * Partition `[0, count)` into balanced contiguous slices.
   *
   * Both `maxRanges` and `minGrain` round down to integers with a minimum
   * of one. Inputs shorter than `minGrain` stay together.
   */
  export function partitionRange(
    count: number,
    maxRanges: number,
    minGrain?: number,
  ): IWorkRange[] {
    return partitionImplicitRange(count, maxRanges, minGrain);
  }

  /** What a skin at one pose does not meet of what was asked of it. */
  export type IMiss = ISkinMiss;

  /** Bind a mutable projection workspace to one instance. */
  export interface IMeshContact {
    instantiate(): IProjectMeshContact;

    /** Bind a full posed-surface reader for CPU clients. */
    instantiatePositions(): IMeshPlacement;
  }

  /**
   * Write the complete posed surface in metres, in the frame of the model.
   *
   * Supply driven weights for the strain solve and the resolved weights
   * including expressions for the resulting surface. Omit the latter when
   * they coincide. Each placement overwrites the caller's XYZ buffer. For
   * rest-space fitting, supply an additional buffer of nine entries per
   * vertex for the row-major linear parts of the skin transforms.
   */
  export interface IMeshPlacement {
    /**
     * Sample the same skin before strain and contact for a fitting control.
     *
     * @returns What the surface does not meet of its correctives, or `undefined` where it meets all.
     */
    skin(
      posed: readonly IAutoMovieResolvedBone[],
      positions: Float64Array,
      weights?: readonly (number | undefined)[],
    ): IMiss | undefined;

    /**
     * Reconstruct the driven surface, add expressions and project contact.
     *
     * @returns What the surface does not meet of its strain, contact and correctives, or
     *   `undefined` where it meets all.
     */
    project(
      posed: readonly IAutoMovieResolvedBone[],
      positions: Float64Array,
      driven?: readonly (number | undefined)[],
      resolved?: readonly (number | undefined)[],
      jacobians?: Float64Array,
    ): IMiss | undefined;
  }

  /**
   * Reconstruct the driven skin, add expression deltas and project contact.
   *
   * Pass joint-driven target weights in `driven`. When contact or corrected
   * normals need the expressed surface, `readResolved` supplies the full
   * target weights including the driven ones, before contact. Omit it when
   * the driven targets describe the whole pose.
   *
   * On a strain mesh, pass a source-sized buffer in `normals` for what the
   * displacement adds to the unit normal of the posed surface, carried back
   * through the blend of each vertex. Only the entries listed in
   * normalVertices are valid, at three times the source vertex index.
   *
   * A draw that already evaluated the skin's `correctives` at this pose passes
   * their offsets as `corrected`, so the network runs once. The displacement
   * then starts from the corrected rest surface either way.
   */
  export interface IProjectMeshContact {
    (
      posed: readonly IAutoMovieResolvedBone[],
      driven?: readonly (number | undefined)[],
      normals?: Float64Array,
      readResolved?: () => readonly (number | undefined)[],
      corrected?: Float64Array,
    ): IDisplacement;
  }

  /** Sparse displacements in the rest and posed frames, ordered by vertex. */
  export interface IDisplacement {
    /** Number of regions selected by the posed overlap gate. */
    regions: number;
    /** Original mesh indices, strictly increasing. */
    vertices: Int32Array;
    /** Rest-space morph deltas, xyz per vertex. */
    positions: Float64Array;
    /** Posed shifts, xyz per vertex. */
    shifts: Float64Array;
    /** When requested, points of changed faces, including fixed neighbours. */
    normalVertices?: Int32Array;
    /**
     * What the surface does not meet of its strain, contact and own correctives. Absent where it
     * meets all. What supplied `corrected` offsets stay short of is known to their caller.
     */
    missed?: IMiss;
  }

  /**
   * Choose the in-between angles of a pose-driven sparse displacement so that
   * linear interpolation between neighbouring kept samples stays within
   * `tolerance` at each interval's quarter points and midpoint, splitting
   * intervals from both ends up to `limit` samples. A span that the limit leaves above
   * the tolerance states its error in `missed` of its first sample. That error is read,
   * or estimated where a vertex starts to move between two read angles, and the angles
   * between the read ones stay unproven. State `speed`, the greatest speed of a
   * displacement, to bound the error at every angle instead.
   *
   * @returns The kept samples by increasing angle, both ends included.
   */
  export function bakeInBetweens(input: IInBetweenSpec & {
    sample: (angle: number) => { vertices: Int32Array; shifts: Float64Array };
    /** Return displacements in the order of the requested sample angles. */
    batchMap?: IBatchMap;
  }): IInBetweenSample[] {
    return bakeImplicitInBetweens(input);
  }

  /**
   * Bake independent angle domains in lockstep waves.
   *
   * Each call to `evaluateWave` receives the ready angles for all active
   * specs. Return one displacement per request in the same order. The samples
   * state what a limit leaves open, as those of {@link bakeInBetweens} do.
   */
  export function bakeInBetweensBatch(
    specs: readonly IInBetweenSpec[],
    evaluateWave: (
      requests: readonly IInBetweenWaveRequest[],
    ) => readonly { vertices: Int32Array; shifts: Float64Array }[],
  ): IInBetweenSample[][] {
    return bakeImplicitInBetweensBatch(specs, evaluateWave);
  }
}
