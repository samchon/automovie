import type {
  AutoMovieHumanoidBone,
  IAutoMovieGeometryActorReader,
  IAutoMovieGeometrySelector,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineHumanoidJointAxes } from "../../kinematics/AutoMovieEngineHumanoidJointAxes";
import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { prepareResolvePose } from "../pose-resolution/prepareResolvePose";
import { of } from "../rigid-transforms/transform/of";
import { prepareOrRefuse } from "./prepareOrRefuse";

/** Bind the point an actor selector names: its root, or one resolved bone. */
export function prepareActorSelector(
  selector: Extract<IAutoMovieGeometrySelector, { kind: "actor" }>,
  actor: IAutoMovieGeometryActorReader.ICompiledActor,
): (spatial: IAutoMovieGeometryActorReader.ISpatialSample) => IAutoMovieVector3 {
  if (selector.bone === undefined) return (spatial) => spatial.position;
  const rig: IAutoMovieSkeleton | null = actor.model.skeleton;
  const resolve =
    rig === null
      ? null
      : prepareOrRefuse(() =>
          prepareResolvePose(
            rig,
            AutoMovieEngineHumanoidJointAxes,
            undefined,
            undefined,
            [selector.bone as AutoMovieHumanoidBone],
          ),
        );
  return (spatial): IAutoMovieVector3 => {
    if (resolve === null)
      throw new Error(
        `Actor "${selector.actor}" has no skeleton, so bone "${selector.bone}" cannot resolve.`,
      );
    const [bone]: IAutoMovieResolvedBone[] = resolve(spatial.pose);
    if (bone === undefined)
      throw new Error(
        `Actor "${selector.actor}" has no resolved bone "${selector.bone}". Correct the selector or rig.`,
      );
    const rootPoint: IAutoMovieVector3 =
      spatial.poseRoot === null
        ? bone.worldPosition
        : placeTransformedPoint(
            of(spatial.poseRoot.translation, spatial.poseRoot.rotation),
            bone.worldPosition,
          );
    return placeTransformedPoint(spatial.nodeTransform, rootPoint);
  };
}
