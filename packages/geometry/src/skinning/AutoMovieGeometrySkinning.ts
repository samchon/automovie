import type {
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBoneHeat } from "../internal/model-skin/IBoneHeat";
import type { IBoneHeatInput } from "../internal/model-skin/IBoneHeatInput";
import { meshBoneHeat } from "../internal/model-skin/meshBoneHeat";
import * as prepareBoneRotationModule from "../internal/skinning/prepareBoneRotation";
import type * as iHungMesh from "../internal/skinning/IHungMesh";
import type * as iLinkContactRequest from "../internal/skinning/ILinkContactRequest";
import type * as iPreparedFoldOffsets from "../internal/skinning/IPreparedFoldOffsets";
import type * as iSkinBone from "../internal/skinning/ISkinBone";
import type * as iSkinContactBinding from "../internal/skinning/ISkinContactBinding";
import type * as iSkinEnvelopeInput from "../internal/skinning/ISkinEnvelopeInput";
import type * as iSkinEnvelopeResult from "../internal/skinning/ISkinEnvelopeResult";
import type * as iSkinEnvelopeWorkspace from "../internal/skinning/ISkinEnvelopeWorkspace";
import type * as iSkinFoldTopology from "../internal/skinning/ISkinFoldTopology";
import type * as iSkinHoldRule from "../internal/skinning/ISkinHoldRule";
import type * as iSkinRestSphere from "../internal/skinning/ISkinRestSphere";
import type * as iSkinSlopeLayout from "../internal/skinning/ISkinSlopeLayout";
import type * as iSkinStance from "../internal/skinning/ISkinStance";
import * as computePoseEnvelopeModule from "../internal/skinning/computePoseEnvelope";
import * as createSkinEnvelopeWorkspaceModule from "../internal/skinning/createSkinEnvelopeWorkspace";
import * as prepareFoldOffsetsModule from "../internal/skinning/prepareFoldOffsets";
import * as prepareRestSphereModule from "../internal/skinning/prepareRestSphere";
import * as prepareSkinContactModule from "../internal/skinning/prepareSkinContact";
import * as prepareSkinFoldTopologyModule from "../internal/skinning/prepareSkinFoldTopology";
import { prepareSkinHanging } from "../internal/skinning/prepareSkinHanging";
import * as prepareSkinHoldModule from "../internal/skinning/prepareSkinHold";
import * as prepareSkinJacobiansModule from "../internal/skinning/prepareSkinJacobians";
import * as prepareSkinMeshModule from "../internal/skinning/prepareSkinMesh";
import * as prepareSkinMeshIntoModule from "../internal/skinning/prepareSkinMeshInto";
import * as prepareSkinNormalsModule from "../internal/skinning/prepareSkinNormals";
import * as prepareSkinOffsetsModule from "../internal/skinning/prepareSkinOffsets";
import * as prepareSkinSlopesModule from "../internal/skinning/prepareSkinSlopes";
import * as resolveSmoothVerticesModule from "../internal/skinning/resolveSmoothVertices";

/** Public pose-driven mesh deformation operations. */
export namespace AutoMovieGeometrySkinning {
  /**
   * Read world rotations from one unchanged pose. A matching index wins.
   * On the first miss the reader indexes the first occurrence of each name,
   * then uses that index on later misses. An absent name throws.
   */
  export function prepareBoneRotation(
    posed: readonly IAutoMovieResolvedBone[],
  ): (name: string, hintIndex: number) => IAutoMovieQuaternion {
    return prepareBoneRotationModule.prepareBoneRotation(posed);
  }

  /** Prepare admitted mesh vertices and links at rest for skinning by posed links. */
  export function prepareSkinMesh(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
  ) => number[] {
    return prepareSkinMeshModule.prepareSkinMesh(mesh, rest);
  }

  /**
   * Prepare a zero-allocation skinning evaluator writing posed vertex
   * positions `[x, y, z, ...]` into a caller-owned `Float64Array`. An optional
   * subset writes only the listed source vertices at their original offsets.
   * Pass the pose's corrective offsets when available. To carry displacements
   * in the same pass, supply a second output buffer of length `9 * k`. It
   * receives the row-major 3 by 3 Jacobians of the first k selected vertices,
   * in subset order or source order when no subset is given. Partial and
   * excess rows raise `RangeError` before either output is written. The rest
   * points are copied at the first pose, so the output may be the mesh's own
   * position array. Correctives read that array again at the first pose that
   * works a fold, so a mesh with folds needs another output.
   */
  export function prepareSkinMeshInto(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
    morphWeights?: readonly (number | undefined)[],
    subset?: Int32Array,
    offsets?: Float64Array,
    matrices?: Float64Array,
  ) => Float64Array {
    return prepareSkinMeshIntoModule.prepareSkinMeshInto(mesh, rest);
  }

  /** Read-only connectivity for fold passes over the same immutable rest surface. */
  export type ISkinFoldTopology = iSkinFoldTopology.ISkinFoldTopology;

  /** Prepare physical seam groups and ordered neighbors for several fold passes. */
  export function prepareSkinFoldTopology(
    mesh: Pick<IAutoMovieMesh, "positions" | "indices" | "physicalVertices">,
  ): ISkinFoldTopology {
    return prepareSkinFoldTopologyModule.prepareSkinFoldTopology(mesh);
  }

  /** The physical group of each rest vertex and the prepared fold evaluator. */
  export type IPreparedFoldOffsets = iPreparedFoldOffsets.IPreparedFoldOffsets;

  /**
   * Prepare the skin's fold offsets and share the same points with another pass.
   *
   * @param mesh A skinned mesh with correctives. Physical sources identify
   *   copies. Without a source table folds join exact rest positions only.
   * @param rest The links at rest.
   * @returns A writable group table and an independent evaluator. Changing
   *   the table after preparation has no effect on subsequent offsets.
   */
  export function prepareFoldOffsets(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    topology?: ISkinFoldTopology,
  ): IPreparedFoldOffsets {
    return prepareFoldOffsetsModule.prepareFoldOffsets(mesh, rest, topology);
  }

  /**
   * Prepare what one pose adds to each rest vertex of a skin with folds,
   * `[x, y, z, ...]` in metres: their fairing. `prepareSkinMesh` and
   * `prepareSkinMeshInto` already add it, so only a draw that blends the joints
   * itself reads it here. `prepareFoldOffsets` also tells how far a pose stays short of it.
   *
   * @param mesh A mesh whose skin has correctives.
   * @param rest The links at rest, where every displacement is zero.
   * @returns The evaluator. Its buffer is zero away from the folds and valid
   *   until the next pose.
   */
  export function prepareSkinOffsets(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    topology?: ISkinFoldTopology,
  ): (posed: readonly IAutoMovieResolvedBone[]) => Float64Array {
    return prepareSkinOffsetsModule.prepareSkinOffsets(mesh, rest, topology);
  }

  /**
   * Prepare what the folds of a corrected skin add to its normals, for a draw that
   * blends the joints itself. A normal of the displaced rest shape is wrong at a
   * deep bend, where that shape folds over itself. So the unit normals of the posed
   * surface are taken with the folds and without them, and their difference is
   * carried back through each vertex's blend. The draw turns it by the blend and
   * adds it to the unit normal of the skin without folds.
   *
   * Copies of a point with the same normal, such as those of a texture seam, get
   * one addition. A mesh without normals is read copy by copy.
   *
   * @param mesh A skinned mesh in its rest shape.
   * @param vertices The vertices to read.
   * @param rest The links at rest.
   * @returns The evaluator. `offsets` are what `prepareSkinOffsets` gives for the
   *   same pose. It writes the additions into `out`, `[x, y, z, ...]` by source
   *   vertex, and leaves every other vertex alone. They are zero away from the
   *   folds. It returns the greatest length by which a unit normal stays short of its
   *   change, because its joints press the skin nearly flat there.
   */
  export function prepareSkinNormals(
    mesh: IAutoMovieMesh,
    vertices: Int32Array,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    offsets: Float64Array,
    out: Float64Array,
  ) => number {
    return prepareSkinNormalsModule.prepareSkinNormals(mesh, vertices, rest);
  }

  /**
   * Map each vertex to the first one that shares its point and its normal. It
   * joins the copies that a texture seam made of one smooth point, and leaves a
   * hard edge or a mesh without normals apart.
   *
   * @returns The first vertex of each vertex's group, by vertex.
   */
  export function resolveSmoothVertices(
    mesh: Pick<IAutoMovieMesh, "positions" | "normals" | "physicalVertices">,
  ): Int32Array {
    return resolveSmoothVerticesModule.resolveSmoothVertices(mesh);
  }

  /**
   * Prepare the reader of skinning's linear part at chosen vertices: the 3 x 3
   * matrix carrying a rest-space displacement of a vertex, such as a morph
   * target's, to its posed displacement as `prepareSkinMeshInto` skins it.
   * Skinning is affine in the rest position for fixed weights, so the matrix
   * is exact.
   *
   * @returns The reader writing nine row-major entries per listed vertex into
   *   `out`.
   */
  export function prepareSkinJacobians(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    vertices: ArrayLike<number>,
    out: Float64Array,
  ) => Float64Array {
    return prepareSkinJacobiansModule.prepareSkinJacobians(mesh, rest);
  }

  /**
   * Prepare to hang rigid meshes on a skin, such as clothes on a person, so that they follow its
   * joints. Each vertex takes the weights of the nearest place of the skin and keeps its way from
   * there. Targets, correctives, strain and contact of the skin do not reach what hangs on it.
   * Where the joints press the skin nearly flat in the stance, a mesh that was laid on it there
   * stands nearer to it than it lay, and the answer says by how much in `short`.
   *
   * @param skin The skin at rest, with faces.
   * @param stance How the skin stands while the meshes lie on it. Absent: at rest.
   * @returns A copy of a mesh at rest with its weights. With `anchor` the whole mesh hangs on the
   *   place of the skin that is nearest to that point, as a button does.
   */
  export function prepareHanging(
    skin: IAutoMovieMesh,
    stance?: ISkinStance,
  ): (mesh: IAutoMovieMesh, anchor?: IAutoMovieVector3) => IHungMesh {
    return prepareSkinHanging(skin, stance);
  }

  /**
   * Prepare how the weights of a skin change along its surface at rest, which a
   * draw that blends the joints itself needs for the normals of the posed surface.
   *
   * @returns The layout, or `undefined` where no weight changes along the surface.
   */
  export function prepareSkinSlopes(
    mesh: Pick<
      IAutoMovieMesh,
      "positions" | "indices" | "normals" | "physicalVertices" | "skin"
    >,
  ): ISkinSlopeLayout | undefined {
    return prepareSkinSlopesModule.prepareSkinSlopes(mesh);
  }

  /**
   * Prepare how far a pose has to bring each rest vertex back, so that it lies no farther from
   * its bones than at rest. It serves to make shapes for a skin once. No draw reads it.
   *
   * @param mesh A skinned mesh.
   * @param bones The bones of its joints at rest.
   * @param rest The links at rest.
   * @param rule How far a point comes back where its bones disagree. Without it, every point that
   *   several bones move takes the mean of its excess over them.
   * @returns The evaluator. It adds the ways back at one pose, before the blend and in metres, to
   *   displacements `[x, y, z, ...]` that are zero. It returns the greatest distance by which a
   *   posed point stays short of its way, because its joints press the skin nearly flat there.
   */
  export function prepareSkinHold(
    mesh: IAutoMovieMesh,
    bones: readonly ISkinBone[],
    rest: readonly IAutoMovieResolvedBone[],
    rule?: ISkinHoldRule,
  ): (posed: readonly IAutoMovieResolvedBone[], offsets: Float64Array) => number {
    return prepareSkinHoldModule.prepareSkinHold(mesh, bones, rest, rule);
  }

  export type IHungMesh = iHungMesh.IHungMesh;
  export type ISkinStance = iSkinStance.ISkinStance;
  export type ISkinBone = iSkinBone.ISkinBone;
  export type ISkinHoldRule = iSkinHoldRule.ISkinHoldRule;
  export type ISkinSlopeLayout = iSkinSlopeLayout.ISkinSlopeLayout;
  export type ISkinRestSphere = iSkinRestSphere.ISkinRestSphere;
  export type ISkinEnvelopeWorkspace = iSkinEnvelopeWorkspace.ISkinEnvelopeWorkspace;
  export type ISkinEnvelopeInput = iSkinEnvelopeInput.ISkinEnvelopeInput;
  export type ISkinEnvelopeResult = iSkinEnvelopeResult.ISkinEnvelopeResult;
  export type ILinkContactRequest = iLinkContactRequest.ILinkContactRequest;
  export type ISkinContactBinding = iSkinContactBinding.ISkinContactBinding;

  /** Compute the AABB-centred bounding sphere of packed rest positions `[x, y, z, ...]`. */
  export function prepareRestSphere(
    positions: ArrayLike<number>,
    count: number,
  ): ISkinRestSphere {
    return prepareRestSphereModule.prepareRestSphere(positions, count);
  }

  /** Allocate a caller-owned reusable scratch workspace for {@link computePoseEnvelope}. */
  export function createSkinEnvelopeWorkspace(
    initialJoints?: number,
  ): ISkinEnvelopeWorkspace {
    return createSkinEnvelopeWorkspaceModule.createSkinEnvelopeWorkspace(initialJoints);
  }

  /**
   * Compute the posed joint-only culling sphere using a caller-owned workspace,
   * returning `null` if no joints are used. The radius is infinite where the
   * dual quaternions that one vertex blends can cancel or fall within the rounding
   * of the reader.
   */
  export function computePoseEnvelope(
    input: ISkinEnvelopeInput,
    workspace: ISkinEnvelopeWorkspace,
  ): ISkinEnvelopeResult | null {
    return computePoseEnvelopeModule.computePoseEnvelope(input, workspace);
  }

  /**
   * Weigh how far each vertex of a mesh follows each bone, by the heat that a bone
   * gives to the surface that sees it (Baran and Popović 2007). Any body and any
   * bones serve, and the weights are smooth over the surface.
   *
   * @param mesh A surface that faces outward, in one or more pieces.
   * @param bones The straight pieces of each bone, by their two ends, in the axes of the mesh.
   * @param held Shares of the bones at the vertices where they are known already.
   * @param joints The joints with the thickness of what turns at each. The skin at a joint
   *   blends no wider than that, and farther away by the stated `growth` for each metre.
   *   Without a growth the joint limits the whole surface to that thickness.
   * @param rayCaster Optional prebuilt mesh ray caster for `mesh`, avoiding a redundant BVH build.
   * @param holdMore Derive additional holds from the first solution. Original holds prevail.
   */
  export function weighBones(
    mesh: Parameters<typeof meshBoneHeat>[0],
    bones: IBoneHeatInput["bones"],
    held?: IBoneHeatInput["held"],
    joints?: IBoneHeatInput["joints"],
    rayCaster?: Parameters<typeof meshBoneHeat>[4],
    holdMore?: IBoneHeatInput["holdMore"],
  ): IBoneHeat {
    return meshBoneHeat(mesh, bones, held, joints, rayCaster, holdMore);
  }

  /**
   * Prepare pure-geometry implicit skin contact and corrective
   * displacement bindings without Three.js coupling.
   */
  export function prepareSkinContact(
    request: ILinkContactRequest,
  ): ISkinContactBinding {
    return prepareSkinContactModule.prepareSkinContact(request);
  }
}
