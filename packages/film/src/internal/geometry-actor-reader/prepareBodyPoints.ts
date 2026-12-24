import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkinning,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryActorReader,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { prepareRigPose } from "./prepareRigPose";

/**
 * Bind every vertex of an actor's drawn parts, in world metres, at a sampled
 * placement and pose.
 *
 * A part on a joint moves with it, a skinned part bends with the rig, and a
 * model without a rig moves as one piece. An imported model is read through the
 * proxy geometry its parts carry.
 */
export function prepareBodyPoints({
  model,
}: Pick<IAutoMovieGeometryActorReader.ICompiledActor, "model">): (
  spatial: IAutoMovieGeometryActorReader.ISpatialSample,
) => IAutoMovieVector3[] {
  const rig = model.skeleton;
  const resolve = rig === null ? null : prepareRigPose(rig);
  const rest: IAutoMovieResolvedBone[] | null =
    rig === null || resolve === null
      ? null
      : resolve({ skeleton: rig.id, root: null, joints: [] });
  const parts = model.parts.map((part) => {
    const source: IAutoMovieMesh =
      AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry(part.geometry)
        .mesh;
    const local: IAutoMovieVector3[] = pointsOf(source.positions).map((point) =>
      part.transform === null
        ? point
        : placeTransformedPoint(part.transform, point),
    );
    if (source.skin === null || rest === null)
      return { bone: part.attachedBone, local, bend: null };
    const mesh: IAutoMovieMesh = {
      ...source,
      positions: local.flatMap(({ x, y, z }) => [x, y, z]),
    };
    return {
      bone: null,
      local,
      bend: {
        skin: AutoMovieGeometrySkinning.prepareSkinMesh(
          mesh,
          rest,
          rig?.helpers,
        ),
        morph:
          mesh.targets === undefined
            ? null
            : AutoMovieGeometrySkinning.prepareMorphTargetWeights(mesh.targets),
      },
    };
  });
  return ({ pose, poseRoot, nodeTransform }) => {
    const bones: IAutoMovieResolvedBone[] = resolve?.(pose) ?? [];
    const root =
      poseRoot === null
        ? null
        : AutoMovieGeometryTransform.of(poseRoot.translation, poseRoot.rotation);
    return parts.flatMap(({ bone, local, bend }) => {
      const carrier: IAutoMovieResolvedBone | undefined =
        bone === null ? undefined : bones.find((item) => item.bone === bone);
      const placed: IAutoMovieVector3[] =
        bend !== null
          ? pointsOf(bend.skin(bones, bend.morph?.(pose), pose.helpers))
          : carrier === undefined
            ? local
            : local.map((point) =>
                AutoMovieGeometryVector3.add(
                  carrier.worldPosition,
                  AutoMovieGeometryQuaternion.rotateVector(
                    carrier.worldRotation,
                    point,
                  ),
                ),
              );
      return placed.map((point) =>
        placeTransformedPoint(
          nodeTransform,
          root === null ? point : placeTransformedPoint(root, point),
        ),
      );
    });
  };
}

function pointsOf(positions: ArrayLike<number>): IAutoMovieVector3[] {
  return Array.from(
    { length: Math.floor(positions.length / 3) },
    (_, index) => ({
      x: positions[3 * index]!,
      y: positions[3 * index + 1]!,
      z: positions[3 * index + 2]!,
    }),
  );
}
