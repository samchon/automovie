import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { PELVIS_REACH_STRAIGHT } from "./PELVIS_REACH_STRAIGHT";
import { prepareDrop } from "./prepareDrop";

/**
 * The highest the hips may ride over a set of ankles: at most the asked height,
 * and low enough that every ankle lies within a near-straight leg's reach of
 * its own hip joint. A body whose feet stand a stride apart cannot keep its
 * standing pelvis height, since the hip-to-ankle distance grows with the
 * horizontal offset; the pelvis lowers by exactly the excess (Pythagoras on the
 * hip joint's horizontal offset from the ankle), as the compass gait's pelvis
 * is lowest in double support, where the legs splay (Saunders, Inman and
 * Eberhart 1953, the compass gait their determinants of gait start from).
 * Parameter body: The body, whose thigh, shank and rest hip joints are read.
 * Returns: The reader of the hips' height, world metres, the asked one when every
 * ankle is in reach, from the asked hips' world point, the pelvis heading,
 * degrees about +Y, with a level pelvis, and the ankles the legs must reach,
 * world metres, by side.
 */
export function preparePelvisReachHeight(
  body: IAutoMovieMotionHumanBody,
): (
  hips: IAutoMovieVector3,
  yaw: number,
  ankles: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
) => number {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const hipJoints = prepareHipJoints(body);
  const drop = prepareDrop(
    PELVIS_REACH_STRAIGHT * (body.measure.thigh + body.measure.shank),
  );
  return (
    hips: IAutoMovieVector3,
    yaw: number,
    ankles: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ): number => {
    const heading: IAutoMovieQuaternion = humanFrameTurn(yaw);
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hips,
      AutoMovieEngineQuaternion.rotateVector(heading, rest),
    );
    const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
      root,
      heading,
    );
    return (
      hips.y -
      drop(joints.right, ankles.right, drop(joints.left, ankles.left, 0))
    );
  };
}
