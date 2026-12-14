import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactFreedomAcross } from "../contact-freedom/humanContactFreedomAcross";
import { onto } from "../reach-placement/prepare-human-reach-trajectory-arm/onto";

/**
 * Turn a carried sphere with the throw, preserving the entered grip.
 * The radius from the wrist to the centre follows the shoulder-to-ball
 * direction with the least rotation. A centred wrist defines no radius.
 */
export function prepareCourtBallTurn(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  entry: IAutoMovieRigidTransform,
  centre: IAutoMovieVector3,
): (direction: IAutoMovieVector3) => IAutoMovieQuaternion {
  const hand = `${side}Hand` as const;
  const wrist: IAutoMovieVector3 = context.body.poseResolution
    .prepareBones([hand])
    .map(context.entry.pose)[AutoMovieCoreBoneIndex[hand]]!.worldPosition;
  const radius: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    AutoMovieCoreRigidTransform.preparePoint(entry)(centre),
    wrist,
  );
  if (AutoMovieCoreVector3.length(radius) === 0) return () => entry.rotation;
  const from: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(radius);
  const [across] = humanContactFreedomAcross(from);
  return (direction: IAutoMovieVector3): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.multiply(
      onto(from, AutoMovieCoreVector3.normalize(direction), across),
      entry.rotation,
    );
}
