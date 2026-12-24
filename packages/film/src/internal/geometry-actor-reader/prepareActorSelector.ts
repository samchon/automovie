import {
  AutoMovieGeometryResultOperations,
  AutoMovieGeometryTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieBone,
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
import { prepareRigPose } from "./prepareRigPose";

/**
 * Bind the point an actor selector names: its root, or one joint of its rig.
 *
 * The name is looked up among the joints the actor's own rig declares. A name
 * the rig does not declare refuses and lists those it does.
 */
export function prepareActorSelector(
  selector: Extract<IAutoMovieGeometrySelector, { kind: "actor" }>,
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
): (
  spatial: IAutoMovieGeometryActorReader.ISpatialSample,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  if (selector.bone === undefined)
    return (spatial) => ({ success: true, value: spatial.position });
  const rig: IAutoMovieSkeleton | null = actor.model.skeleton;
  const joint: IAutoMovieBone | undefined = rig?.bones.find(
    (item) => item.bone === selector.bone,
  );
  const resolve =
    rig === null || joint === undefined
      ? null
      : prepareOrRefuse(() => prepareRigPose(rig, [joint.bone]));
  function refuse(
    reason: string,
    spatial: IAutoMovieGeometryActorReader.ISpatialSample,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
    return AutoMovieGeometryResultOperations.refuseGeometry(
      "measurement",
      reason,
      {
        path: "$input.selector.bone",
        value: selector.bone,
        location: { subject: selector.actor, point: spatial.position },
      },
    );
  }
  return (
    spatial,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> => {
    if (rig === null)
      return refuse(
        `Actor "${selector.actor}" has no skeleton, so bone "${selector.bone}" cannot resolve.`,
        spatial,
      );
    const bone: IAutoMovieResolvedBone | undefined = resolve?.(spatial.pose)[0];
    if (bone === undefined)
      return refuse(
        `Actor "${selector.actor}" has no resolved bone "${selector.bone}". Its rig has ${rig.bones.map((item) => `"${item.bone}"`).join(", ")}. Correct the selector or rig.`,
        spatial,
      );
    const rootPoint: IAutoMovieVector3 =
      spatial.poseRoot === null
        ? bone.worldPosition
        : placeTransformedPoint(
            AutoMovieGeometryTransform.of(
              spatial.poseRoot.translation,
              spatial.poseRoot.rotation,
            ),
            bone.worldPosition,
          );
    return {
      success: true,
      value: placeTransformedPoint(spatial.nodeTransform, rootPoint),
    };
  };
}
