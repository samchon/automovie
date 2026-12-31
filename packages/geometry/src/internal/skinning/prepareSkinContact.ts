import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import type { ILinkContactRequest } from "./ILinkContactRequest";
import type { ISkinContactBinding } from "./ISkinContactBinding";
import type { ISkinMiss } from "./ISkinMiss";
import { prepareFoldOffsets } from "./prepareFoldOffsets";
import { prepareSkinPose } from "./prepareSkinPose";
import { withSkinMiss } from "./withSkinMiss";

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

  const pose = prepareSkinPose(mesh, restBones);
  let correctivesEvaluator: ReturnType<typeof prepareFoldOffsets> | undefined;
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
      pose.begin();
      outPositions.set(basePositions);
      // The sparse projector writes only the current pose's affected normals.
      outNormals?.fill(0, 0, length);

      let correctiveOffsets: Float64Array | undefined;
      if (hasCorrectives && mesh.skin?.correctives !== undefined) {
        correctivesEvaluator ??= prepareFoldOffsets(mesh, restBones);
        correctiveOffsets = correctivesEvaluator.evaluate(bones, pose.read);
        for (const v of correctivesEvaluator.written)
          for (let i: number = 3 * v; i < 3 * v + 3; ++i)
            outPositions[i] = outPositions[i]! + correctiveOffsets[i]!;
      }

      const short: number = correctivesEvaluator?.short ?? 0;
      if (!hasContact) {
        const unmet: ISkinMiss | undefined = withSkinMiss(undefined, { short });
        return {
          regions: 0,
          displacedCount: hasCorrectives
            ? (mesh.skin?.correctives?.moved.length ?? 0)
            : 0,
          ...(unmet && { missed: unmet }),
        };
      }

      contactProjector ??= prepareMeshContact(mesh, restBones, undefined, pose).instantiate();

      if (outNormals && mesh.skin?.strain && !normalsScratch)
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
      const missed: ISkinMiss | undefined = withSkinMiss(result.missed, { short });
      return {
        regions: result.regions,
        displacedCount: result.vertices.length,
        ...(missed && { missed }),
      };
    },
  };
}
