import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { listResolvedBones } from "../prop-interception/listResolvedBones";
import { prepareCast as prepareThighSkinPrepareCast } from "./prepare-thigh-skin/prepareCast";

/**
 * Prepare the seated palm's fixed ray against its own thigh in bone metres. The
 * same rigid bone transports both the collider and the authored ray, so their
 * intersection only needs to be found once. Each query places the hit on the
 * actual current thigh frame from the seated leg fit.
 */
export function prepareThighSkin(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (thigh: IAutoMovieResolvedBone) => IAutoMovieVector3 {
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"]["thighFrontLeft"] =
    body.surfaces.regions[
      side === "left" ? "thighFrontLeft" : "thighFrontRight"
    ];
  const identity: IAutoMovieResolvedBone["worldRotation"] = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  const neutral: IAutoMovieResolvedBones = listResolvedBones([
    {
      bone: frame.bone,
      localRotation: identity,
      worldPosition: { x: 0, y: 0, z: 0 },
      worldRotation: identity,
    },
  ]);
  const skin: IAutoMovieVector3 = prepareThighSkinPrepareCast(body)(neutral)(
    frame.point,
    frame.normal,
  );
  return (thigh: IAutoMovieResolvedBone): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      thigh.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(thigh.worldRotation, skin),
    );
}
