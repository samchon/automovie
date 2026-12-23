import { AutoMovieGeometryKinematicsOperations, AutoMovieGeometryResultOperations, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieGeometryActorReader,
  IAutoMovieGeometryError,
  IAutoMovieGeometrySelector,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { prepareOrRefuse } from "./prepareOrRefuse";

/** Bind the point an actor selector names: its root, or one resolved bone. */
export function prepareActorSelector(
  selector: Extract<IAutoMovieGeometrySelector, { kind: "actor" }>,
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
): (
  spatial: IAutoMovieGeometryActorReader.ISpatialSample,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  if (selector.bone === undefined)
    return (spatial) => ({ success: true, value: spatial.position });
  const rig: IAutoMovieSkeleton | null = actor.model.skeleton;
  const resolve =
    rig === null
      ? null
      : prepareOrRefuse(() =>
          AutoMovieGeometryKinematicsOperations.prepareResolvePose(
            rig,
            AutoMovieGeometryKinematicsOperations.HUMANOID_JOINT_AXES,
            undefined,
            undefined,
            [selector.bone as AutoMovieHumanoidBone],
          ),
        );
  return (
    spatial,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> => {
    if (resolve === null)
      return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
        `Actor "${selector.actor}" has no skeleton, so bone "${selector.bone}" cannot resolve.`,
        {
          path: "$input.selector.bone",
          value: selector.bone,
          location: { subject: selector.actor, point: spatial.position },
        },
      );
    const [bone]: IAutoMovieResolvedBone[] = resolve(spatial.pose);
    if (bone === undefined)
      return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
        `Actor "${selector.actor}" has no resolved bone "${selector.bone}". Correct the selector or rig.`,
        {
          path: "$input.selector.bone",
          value: selector.bone,
          location: { subject: selector.actor, point: spatial.position },
        },
      );
    const rootPoint: IAutoMovieVector3 =
      spatial.poseRoot === null
        ? bone.worldPosition
        : placeTransformedPoint(
            AutoMovieGeometryTransform.of(spatial.poseRoot.translation, spatial.poseRoot.rotation),
            bone.worldPosition,
          );
    return {
      success: true,
      value: placeTransformedPoint(spatial.nodeTransform, rootPoint),
    };
  };
}
