import { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import type { ILinkContactRequest } from "./ILinkContactRequest";
import type { ISkinContactBinding } from "./ISkinContactBinding";
import { prepareSkinOffsets } from "./prepareSkinOffsets";

/**
 * Prepare a pure-geometry implicit skin-contact and corrective displacement
 * binding, keeping implicit HRBF projection and corrective evaluation in
 * `@automovie/geometry` without Three.js coupling.
 */
export function prepareSkinContact(
  { mesh, rest: restBones }: ILinkContactRequest,
): ISkinContactBinding {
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
      const { bones, weights, outPositions, outNormals } = input;
      const basePositions: ArrayLike<number> = mesh.positions;
      const length = basePositions.length;
      if (outPositions.length < length || (outNormals && outNormals.length < length))
        throw new RangeError("Skin contact needs one output vector per vertex.");
      outPositions.set(basePositions);
      // The sparse projector writes only the current pose's affected normals.
      outNormals?.fill(0, 0, length);

      let correctiveOffsets: Float64Array | undefined;
      if (hasCorrectives && mesh.skin?.correctives !== undefined) {
        correctivesEvaluator ??= prepareSkinOffsets(mesh, restBones);
        correctiveOffsets = correctivesEvaluator(bones);
        for (let i: number = 0; i < length; ++i)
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
        const factory = AutoMovieGeometryImplicitSkinning.prepareMeshContact(
          mesh,
          restBones,
        );
        contactProjector = factory.instantiate();
      }

      if (outNormals !== undefined && normalsScratch === undefined)
        normalsScratch = new Float64Array(length);

      const result: AutoMovieGeometryImplicitSkinning.IDisplacement =
        contactProjector(
          bones,
          weights,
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
