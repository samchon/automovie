import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IBatchMap as IBatchMapInternal } from "../internal/implicit-surface/IBatchMap";
import type { IImplicitInBetweenSample } from "../internal/implicit-surface/IImplicitInBetweenSample";
import type { IImplicitInBetweenSpec } from "../internal/implicit-surface/IImplicitInBetweenSpec";
import type { IImplicitInBetweenWaveRequest } from "../internal/implicit-surface/IImplicitInBetweenWaveRequest";
import type { IImplicitRegionIndex } from "../internal/implicit-surface/IImplicitRegionIndex";
import type { IImplicitRegionIndexInput } from "../internal/implicit-surface/IImplicitRegionIndexInput";
import type { IImplicitWorkRange } from "../internal/implicit-surface/IImplicitWorkRange";
import { bakeImplicitInBetweens } from "../internal/implicit-surface/bakeImplicitInBetweens";
import { bakeImplicitInBetweensBatch } from "../internal/implicit-surface/bakeImplicitInBetweensBatch";
import { fitImplicitRegion } from "../internal/implicit-surface/fitImplicitRegion";
import { partitionImplicitRange } from "../internal/implicit-surface/partitionImplicitRange";
import { prepareImplicitContact } from "../internal/implicit-surface/prepareImplicitContact";
import { prepareImplicitRegionIndex } from "../internal/implicit-surface/prepareImplicitRegionIndex";
import { prepareMeshContact as prepareMeshContactOwner } from "../internal/implicit-surface/prepareMeshContact";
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
  ): IAutoMovieImplicitRegion | null {
    return fitImplicitRegion(
      positions,
      normals,
      vertices,
      segment,
      joined,
      samples,
    );
  }

  /**
   * Prepare the contact projection over fitted regions.
   *
   * Each region's field rides its carrier bone rigidly from rest. Per pose,
   * for each listed region pair whose posed field bounds overlap, a vertex of
   * either region inside the other's bounds that the other's field invades
   * moves by Newton steps onto the crease of the two fields, measured against
   * its own field's value at rest, so a vertex no other field invades stays
   * where skinning put it. Each side stops `clearance` short of the crease, so
   * the two tessellations' chords do not cross there. The result depends on
   * the pose alone.
   *
   * @param input.carriers Each region's carrier, as an index into the rest
   *   and posed bone lists.
   * @param input.vertexRegions Each vertex's region, or -1.
   * @param input.pairs The region pairs whose contact is resolved.
   * @param input.clearance Each side's gap to the crease, metres.
   * @returns The projection of posed positions under posed bones: the moved
   *   vertices in increasing order and their posed displacements.
   */
  export function prepareContact(input: IContactInput): IProjectContact {
    return prepareImplicitContact(input);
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
  }

  /**
   * Refine an active contact bake before inverse skinning. Only the
   * participating regions have posed positions. Return the combined
   * posed shifts in strictly increasing vertex order.
   */
  export type RefineProjection = (
    positions: ArrayLike<number>,
    projection: IProjection,
  ) => IProjection;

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
    helpers?: readonly IAutoMovieHelperBone[],
    options?: {
      /** Shared mesh index reused across preparations over one mesh. */
      index?: IRegionIndex;
      /**
       * Skip scattering morph targets into per-region pieces; valid only when
       * every driven morph weight is exactly zero through the evaluated
       * poses, so the morph contribution vanishes either way.
       */
      skipTargets?: boolean;
    },
  ): IMeshContact {
    return prepareMeshContactOwner(mesh, rest, helpers, options);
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
  export type IBatchMap = IBatchMapInternal;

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
   * Write the complete posed surface in metres, in skeleton world space.
   *
   * Supply driven weights for the strain solve and the resolved weights
   * including expressions for the resulting surface. Omit the latter when
   * they coincide. Each placement overwrites the caller's XYZ buffer. For
   * rest-space fitting, supply an additional buffer of nine entries per
   * vertex for the row-major linear parts of the skin transforms.
   */
  export interface IMeshPlacement {
    /** Sample the same skin before strain and contact for a fitting control. */
    skin(
      posed: readonly IAutoMovieResolvedBone[],
      positions: Float64Array,
      weights?: readonly (number | undefined)[],
      helpers?: readonly IAutoMovieHelperPose[],
    ): void;

    /**
     * Reconstruct the driven surface, add expressions and project contact.
     *
     * @returns What the surface does not meet of its strain, or `undefined` where it meets all.
     */
    project(
      posed: readonly IAutoMovieResolvedBone[],
      positions: Float64Array,
      driven?: readonly (number | undefined)[],
      helpers?: readonly IAutoMovieHelperPose[],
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
   * On a strain mesh with authored normals, pass a source-sized normal
   * buffer for corrected base directions. Only the entries listed in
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
      helperPoses?: readonly IAutoMovieHelperPose[],
      normals?: Float64Array,
      readResolved?: () => readonly (number | undefined)[],
      corrected?: Float64Array,
      refine?: RefineProjection,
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
    /** What the surface does not meet of its strain. Absent where it meets all. */
    missed?: IMiss;
  }

  /**
   * Choose the in-between angles of a pose-driven sparse displacement so that
   * linear interpolation between neighbouring kept samples stays within
   * `tolerance` at each interval's quarter points and midpoint, splitting
   * intervals from both ends up to `limit` samples.
   *
   * @returns The kept samples by increasing angle, both ends included.
   */
  export function bakeInBetweens(input: {
    from: number;
    to: number;
    tolerance: number;
    limit: number;
    sample: (angle: number) => { vertices: Int32Array; shifts: Float64Array };
    /** Return displacements in the order of the requested sample angles. */
    batchMap?: IBatchMap;
  }): { angle: number; vertices: Int32Array; shifts: Float64Array }[] {
    return bakeImplicitInBetweens(input);
  }

  /**
   * Bake independent angle domains in lockstep waves.
   *
   * Each call to `evaluateWave` receives the ready angles for all active
   * specs. Return one displacement per request in the same order.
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
