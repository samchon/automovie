import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import type { ILinkContactRequest } from "./ILinkContactRequest";
import type { ISkinContactBinding } from "./ISkinContactBinding";
import type { ISkinContactRequest } from "./ISkinContactRequest";
import { prepareSkinOffsets } from "./prepareSkinOffsets";

/**
 * Prepare a pure-geometry rest-pose implicit skin-contact and corrective
 * displacement binding, keeping rest bone resolution, implicit HRBF projection
 * and corrective evaluation in `@automovie/geometry` without Three.js coupling.
 */
export function prepareSkinContact(
  request: ISkinContactRequest | ILinkContactRequest,
): ISkinContactBinding {
  const { mesh } = request;
  const helpers = "rest" in request ? undefined : request.skeleton.helpers;
  const restBones: readonly IAutoMovieResolvedBone[] = "rest" in request
    ? request.rest
    : prepareResolvePose(request.skeleton, request.jointAxes, request.restFrames)({
        skeleton: request.skeleton.id,
        root: null,
        joints: [],
      });
  const hasContact: boolean =
    mesh.contact !== undefined || mesh.skin?.strain !== undefined;
  const hasCorrectives: boolean = mesh.skin?.correctives !== undefined;

  let correctivesEvaluator:
    | ReturnType<typeof prepareSkinOffsets>
    | undefined;
  let contactProjector:
    | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
    | undefined;
  let normalsScratch: Float64Array | undefined;

  return {
    restBones,
    hasContact,
    hasCorrectives,
    evaluate(input) {
      const { bones, weights, helpers: posed, outPositions, outNormals } = input;
      const basePositions: ArrayLike<number> = mesh.positions;
      for (let i: number = 0; i < outPositions.length; ++i)
        outPositions[i] = basePositions[i]!;

      let correctiveOffsets: Float64Array | undefined;
      if (hasCorrectives && mesh.skin?.correctives !== undefined) {
        correctivesEvaluator ??= prepareSkinOffsets(
          mesh,
          restBones,
          helpers,
        );
        correctiveOffsets = correctivesEvaluator(bones, posed);
        for (let i: number = 0; i < outPositions.length; ++i)
          outPositions[i] = outPositions[i]! + correctiveOffsets[i]!;
      }

      if (!hasContact) {
        return {
          regions: 0,
          displacedCount: hasCorrectives
            ? (mesh.skin?.correctives?.moved.length ?? 0)
            : 0,
        };
      }

      if (contactProjector === undefined) {
        const contactMesh: IAutoMovieMesh = mesh;
        const factory = AutoMovieGeometryImplicitSkinning.prepareMeshContact(
          contactMesh,
          restBones,
          helpers,
        );
        contactProjector = factory.instantiate();
      }

      if (outNormals !== undefined && normalsScratch === undefined)
        normalsScratch = new Float64Array(outNormals.length);

      const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
        contactProjector(
          bones,
          weights,
          posed,
          outNormals !== undefined ? normalsScratch : undefined,
          undefined,
          correctiveOffsets,
        );
      for (let i: number = 0; i < result.vertices.length; ++i) {
        const v: number = result.vertices[i]!;
        const o: number = 3 * v;
        outPositions[o] = outPositions[o]! + result.positions[3 * i]!;
        outPositions[o + 1] = outPositions[o + 1]! + result.positions[3 * i + 1]!;
        outPositions[o + 2] = outPositions[o + 2]! + result.positions[3 * i + 2]!;
      }
      if (
        outNormals !== undefined && result.normalVertices !== undefined && normalsScratch !== undefined
      ) {
        for (let i: number = 0; i < result.normalVertices.length; ++i) {
          const v: number = result.normalVertices[i]!;
          const o: number = 3 * v;
          outNormals[o] = normalsScratch[o]!;
          outNormals[o + 1] = normalsScratch[o + 1]!;
          outNormals[o + 2] = normalsScratch[o + 2]!;
        }
      }
      return {
        regions: result.regions,
        displacedCount: result.vertices.length,
        ...(result.missed && { missed: result.missed }),
      };
    },
  };
}
