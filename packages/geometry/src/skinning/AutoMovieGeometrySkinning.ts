import {
  type IAutoMovieHelperBone,
  type IAutoMovieHelperPose,
  type IAutoMovieMesh,
  type IAutoMovieMeshMorphTarget,
  type IAutoMoviePose,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  type IAutoMovieSkinRollHelper,
  type IAutoMovieTransform,
} from "@automovie/interface";

import { prepareHelperLocals as prepareHelperLocalsOwner } from "../internal/helper-joints/prepareHelperLocals";
import type { IBoneHeat as internalIBoneHeat } from "../internal/model-skin/IBoneHeat";
import type { IBoneHeatInput as internalIBoneHeatInput } from "../internal/model-skin/IBoneHeatInput";
import { meshBoneHeat as meshBoneHeatOwner } from "../internal/model-skin/meshBoneHeat";
import type { ILinkContactRequest as internalILinkContactRequest } from "../internal/skinning/ILinkContactRequest";
import type { ISkinContactBinding as internalISkinContactBinding } from "../internal/skinning/ISkinContactBinding";
import type { ISkinContactRequest as internalISkinContactRequest } from "../internal/skinning/ISkinContactRequest";
import type { ISkinEnvelopeInput as internalISkinEnvelopeInput } from "../internal/skinning/ISkinEnvelopeInput";
import type { ISkinEnvelopeResult as internalISkinEnvelopeResult } from "../internal/skinning/ISkinEnvelopeResult";
import type { ISkinEnvelopeWorkspace as internalISkinEnvelopeWorkspace } from "../internal/skinning/ISkinEnvelopeWorkspace";
import type { ISkinRestSphere as internalISkinRestSphere } from "../internal/skinning/ISkinRestSphere";
import { computePoseEnvelope as computePoseEnvelopeOwner } from "../internal/skinning/computePoseEnvelope";
import { createSkinEnvelopeWorkspace as createSkinEnvelopeWorkspaceOwner } from "../internal/skinning/createSkinEnvelopeWorkspace";
import { prepareMorphTargetWeights as prepareMorphTargetWeightsOwner } from "../internal/skinning/prepareMorphTargetWeights";
import { prepareRestSphere as prepareRestSphereOwner } from "../internal/skinning/prepareRestSphere";
import { prepareSkinContact as prepareSkinContactOwner } from "../internal/skinning/prepareSkinContact";
import { prepareSkinJacobians as prepareSkinJacobiansOwner } from "../internal/skinning/prepareSkinJacobians";
import { prepareSkinMesh as prepareSkinMeshOwner } from "../internal/skinning/prepareSkinMesh";
import { prepareSkinMeshInto as prepareSkinMeshIntoOwner } from "../internal/skinning/prepareSkinMeshInto";
import { prepareSkinNormals as prepareSkinNormalsOwner } from "../internal/skinning/prepareSkinNormals";
import { prepareSkinOffsets as prepareSkinOffsetsOwner } from "../internal/skinning/prepareSkinOffsets";
import { resolveSkinRollHelperRotation as resolveSkinRollHelperRotationOwner } from "../internal/skinning/resolveSkinRollHelperRotation";
import { resolveSmoothVertices as resolveSmoothVerticesOwner } from "../internal/skinning/resolveSmoothVertices";

/** Public pose-driven mesh deformation operations. */
export namespace AutoMovieGeometrySkinning {
  /**
   * Prepare driven morph target weights, one per target.
   *
   * A target without a driver yields `undefined`. A joint factor reads a
   * humanoid bone's angle from the pose's joints or a skeleton helper's from
   * its helpers. An expression factor reads an undriven target's weight by name
   * from `expression`, and zero where it answers none.
   */
  export function prepareMorphTargetWeights(
    targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
  ): (
    pose: IAutoMoviePose,
    expression?: (target: string) => number | undefined,
  ) => (number | undefined)[] {
    return prepareMorphTargetWeightsOwner(targets);
  }

  /**
   * Prepare admitted mesh vertices and rest bones for skinning by posed bones,
   * and by the pose's helpers when the skeleton's `helpers` are given.
   *
   * A helper's scale scales the skin it carries before blending, Kavan et al.
   * 2008's split of a joint's non-rigid part from its blended rigid part.
   */
  export function prepareSkinMesh(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    helpers?: readonly IAutoMovieHelperBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => number[] {
    return prepareSkinMeshOwner(mesh, rest, helpers);
  }

  /**
   * Prepare a zero-allocation skinning evaluator writing posed vertex
   * positions `[x, y, z, ...]` into a caller-owned `Float64Array`, posing the
   * skeleton's `helpers`, when given, by the pose's helper articulation.
   *
   * A helper's scale scales the skin it carries before blending, Kavan et al.
   * 2008's split of a joint's non-rigid part from its blended rigid part.
   * An optional subset writes only the listed source vertices at their
   * original offsets. Pass the pose's corrective offsets when available.
   */
  export function prepareSkinMeshInto(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    helpers?: readonly IAutoMovieHelperBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
    morphWeights?: readonly (number | undefined)[],
    helperPoses?: readonly IAutoMovieHelperPose[],
    subset?: Int32Array,
    offsets?: Float64Array,
  ) => Float64Array {
    return prepareSkinMeshIntoOwner(mesh, rest, helpers);
  }

  /**
   * Prepare what one pose adds to each rest vertex of a skin with folds,
   * `[x, y, z, ...]` in metres: their fairing. `prepareSkinMesh` and
   * `prepareSkinMeshInto` already add it, so only a draw that blends the joints
   * itself reads it here.
   *
   * @param mesh A mesh whose skin has correctives.
   * @param rest The skeleton's rest bones, where every displacement is zero.
   * @param helpers The skeleton's helpers.
   * @returns The evaluator. Its buffer is zero away from the folds and valid
   *   until the next pose.
   */
  export function prepareSkinOffsets(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    helpers?: readonly IAutoMovieHelperBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => Float64Array {
    return prepareSkinOffsetsOwner(mesh, rest, helpers);
  }

  /**
   * Prepare the rest normals of a corrected skin for a draw that blends the
   * joints itself. A normal of the displaced rest shape is wrong at a deep bend,
   * where that shape folds over itself. These are the normals of the posed
   * surface, carried back through each vertex's blend, so the draw's own turn
   * restores them.
   *
   * Copies of a point with the same normal, such as those of a texture seam, get
   * one normal. A mesh without normals is shaded copy by copy.
   *
   * @param mesh A skinned mesh in its rest shape.
   * @param vertices The vertices to shade.
   * @param rest The skeleton's rest bones.
   * @param helpers The skeleton's helpers.
   * @returns The evaluator. `offsets` are what `prepareSkinOffsets` gives for the
   *   same pose. It writes unit normals into `out`, `[x, y, z, ...]` by source
   *   vertex, and leaves every other vertex alone.
   */
  export function prepareSkinNormals(
    mesh: IAutoMovieMesh,
    vertices: Int32Array,
    rest: readonly IAutoMovieResolvedBone[],
    helpers?: readonly IAutoMovieHelperBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    offsets: Float64Array,
    out: Float64Array,
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => void {
    return prepareSkinNormalsOwner(mesh, vertices, rest, helpers);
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
    return resolveSmoothVerticesOwner(mesh);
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
    helpers?: readonly IAutoMovieHelperBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    vertices: ArrayLike<number>,
    out: Float64Array,
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => Float64Array {
    return prepareSkinJacobiansOwner(mesh, rest, helpers);
  }

  /**
   * Prepare the posed local frames of a skeleton's helpers: each helper's rest
   * rotation times its clinical angles on its axes, its rest translation plus
   * its slide, relative to its parent, and the scale of the skin it carries. A
   * helper with `segmentTwist` turns about its rest X axis by its share of its
   * limb segment's twist instead, read from the posed bones. A helper the pose
   * does not list rests, and a segment-twist helper rests without posed bones.
   *
   * @param helpers The skeleton's helpers, parents before children.
   * @param rest The skeleton's rest bones; needed when a helper has
   *   `segmentTwist`.
   * @returns The reader of a pose and its resolved bones, one local frame per
   *   helper in `helpers` order, in records reused across calls.
   */
  export function prepareHelperLocals(
    helpers: readonly IAutoMovieHelperBone[],
    rest?: readonly IAutoMovieResolvedBone[],
  ): (
    pose: Pick<IAutoMoviePose, "helpers">,
    posed?: readonly IAutoMovieResolvedBone[],
  ) => readonly Pick<IAutoMovieTransform, "translation" | "rotation" | "scale">[] {
    return prepareHelperLocalsOwner(helpers, rest);
  }

  /**
   * Evaluate one VRM 1.0 roll-constrained helper joint's local rotation from
   * its source humanoid bone's rest and posed local rotations.
   */
  export function resolveRollHelperRotation(
    sourceRestLocal: IAutoMovieQuaternion,
    sourcePosedLocal: IAutoMovieQuaternion,
    helper: Pick<
      IAutoMovieSkinRollHelper,
      "parent" | "source" | "rest" | "rollAxis" | "weight"
    >,
  ): IAutoMovieQuaternion {
    return resolveSkinRollHelperRotationOwner(
      sourceRestLocal,
      sourcePosedLocal,
      helper,
    );
  }

  export type ISkinRestSphere = internalISkinRestSphere;
  export type ISkinEnvelopeWorkspace = internalISkinEnvelopeWorkspace;
  export type ISkinEnvelopeInput = internalISkinEnvelopeInput;
  export type ISkinEnvelopeResult = internalISkinEnvelopeResult;
  export type ISkinContactRequest = internalISkinContactRequest;
  export type ILinkContactRequest = internalILinkContactRequest;
  export type ISkinContactBinding = internalISkinContactBinding;

  /** Compute the AABB-centred bounding sphere of packed rest positions `[x, y, z, ...]`. */
  export function prepareRestSphere(
    positions: ArrayLike<number>,
    count: number,
  ): ISkinRestSphere {
    return prepareRestSphereOwner(positions, count);
  }

  /** Allocate a caller-owned reusable scratch workspace for {@link computePoseEnvelope}. */
  export function createSkinEnvelopeWorkspace(
    initialJoints?: number,
  ): ISkinEnvelopeWorkspace {
    return createSkinEnvelopeWorkspaceOwner(initialJoints);
  }

  /**
   * Compute the posed joint-only culling sphere using a caller-owned workspace,
   * returning `null` if no joints are used or dual-quaternion pairwise
   * alignment falls at or below `minimumAlignment`.
   */
  export function computePoseEnvelope(
    input: ISkinEnvelopeInput,
    workspace: ISkinEnvelopeWorkspace,
  ): ISkinEnvelopeResult | null {
    return computePoseEnvelopeOwner(input, workspace);
  }

  /**
   * Weigh how far each vertex of a mesh follows each bone, by the heat that a bone
   * gives to the surface that sees it (Baran and Popović 2007). Any body and any
   * bones serve, and the weights are smooth over the surface.
   *
   * @param mesh A surface that faces outward, in one or more pieces.
   * @param bones The straight pieces of each bone, by their two ends, in the axes of the mesh.
   * @param held Shares of the bones at the vertices where they are known already.
   * @param joints The joints with the thickness of what turns at each. The skin around a
   *   joint blends no wider than that.
   */
  export function weighBones(
    mesh: Parameters<typeof meshBoneHeatOwner>[0],
    bones: internalIBoneHeatInput["bones"],
    held?: internalIBoneHeatInput["held"],
    joints?: internalIBoneHeatInput["joints"],
  ): internalIBoneHeat {
    return meshBoneHeatOwner(mesh, bones, held, joints);
  }

  /**
   * Prepare pure-geometry rest-pose implicit skin contact and corrective
   * displacement bindings without Three.js coupling.
   */
  export function prepareSkinContact(
    request: ISkinContactRequest | ILinkContactRequest,
  ): ISkinContactBinding {
    return prepareSkinContactOwner(request);
  }
}
