import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieImplicitRegion,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { bakeImplicitInBetweens } from "../internal/implicit-surface/bakeImplicitInBetweens";
import { fitImplicitRegion } from "../internal/implicit-surface/fitImplicitRegion";
import { prepareImplicitContact } from "../internal/implicit-surface/prepareImplicitContact";
import { prepareMeshContact as prepareMeshContactOwner } from "../internal/implicit-surface/prepareMeshContact";

/**
 * Implicit skinning's contact (Vaillant et al. 2013): fields fitted to a
 * skin's regions at rest, ridden by their bones, push the skinned vertices
 * one region's field invades out onto the crease where the regions meet.
 */
export namespace AutoMovieEngineImplicitSkinning {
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
    return fitImplicitRegion(positions, normals, vertices, segment, joined, samples);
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
  export function prepareContact(input: {
    regions: readonly IAutoMovieImplicitRegion[];
    carriers: ArrayLike<number>;
    restBones: readonly IAutoMovieResolvedBone[];
    restPositions: ArrayLike<number>;
    vertexRegions: ArrayLike<number>;
    pairs: readonly (readonly [number, number])[];
    clearance: number;
  }): (
    posedBones: readonly IAutoMovieResolvedBone[],
    positions: ArrayLike<number>,
  ) => { vertices: Int32Array; shifts: Float64Array } {
    return prepareImplicitContact(input);
  }

  /**
   * Prepare a skinned mesh's contact (`IAutoMovieMesh.contact`): per pose,
   * the crease projection of its skinned positions and each moved vertex's
   * rest displacement, the posed shift carried back by the inverse of
   * skinning's linear part there. Skinning the rest positions plus the
   * displacement, as a sparse target at weight 1, lands each moved vertex
   * exactly on its projection.
   *
   * @returns The reader of a pose's posed bones, in the rest bones' order, its
   *   skinned positions and its helper poses, giving the moved vertices in
   *   increasing order, their rest displacements and their posed shifts.
   */
  export function prepareMeshContact(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    helpers?: readonly IAutoMovieHelperBone[],
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    positions: ArrayLike<number>,
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => { vertices: Int32Array; positions: Float64Array; shifts: Float64Array } {
    return prepareMeshContactOwner(mesh, rest, helpers, jointAxes);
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
  }): { angle: number; vertices: Int32Array; shifts: Float64Array }[] {
    return bakeImplicitInBetweens(input);
  }
}
