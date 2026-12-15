import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TOLERANCE } from "./refine-human-limb-socket-contact/TOLERANCE";

interface IReplaySocket {
  anchor: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

/**
 * Replay the winning bend at the target that produced it.
 *
 * An offset contact can pivot when its wrist cannot hold the preferred
 * rotation. Replay must reproduce the selected rotation and place the
 * original material point. A fixed wrist has no pivot.
 */
export function replayHumanLimbAlternative(
  workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
  target: IAutoMovieVector3,
  alternative: IAutoMovieSeededChainFit,
  socket?: IReplaySocket,
): IAutoMovieSeededChainFit {
  const { props } = workspace.chain;
  const seed: IAutoMovieSwivelSeed | null =
    AutoMovieCoreMotionKinematics.readFittedSeed(workspace, alternative.pose);
  if (seed === null) return alternative;
  // Socket refinement can pivot a free wrist. Its rotation is bound when
  // the placer is prepared, so a replay at that pivot needs its own source.
  const rotation: IAutoMovieQuaternion | undefined =
    socket?.rotation ?? props.effectorRotation;
  const request: IAutoMovieFitChainToTargetProps = {
    ...props,
    target,
    effectorRotation: rotation,
    near: { ...seed, prescribed: true, tolerance: AutoMovieCoreRomTolerance },
  };
  const placer: AutoMovieCoreMotionKinematics.IHingedChainPlacer =
    rotation === props.effectorRotation
      ? workspace.placer
      : AutoMovieCoreMotionKinematics.prepareHingedChainAt(request);
  const placed: AutoMovieCoreMotionKinematics.IHingedChainPlacement | null =
    placer.place(request, seed.swivel, seed.branch);
  if (
    placed === null ||
    placed.seed?.branch !== seed.branch ||
    placed.clamped ||
    placed.shortfall > 0 ||
    placed.blocked > 0
  )
    return alternative;
  const end: IAutoMovieChainBone = workspace.effector(placed.pose);
  if (
    AutoMovieCoreVector3.distance(end.worldPosition, target) >
      AutoMovieCoreFilmTolerance.REFINEMENT ||
    (rotation !== undefined &&
      AutoMovieCoreQuaternion.angle(end.worldRotation, rotation) >
        (Math.PI / 180) * AutoMovieCoreRomTolerance)
  )
    return alternative;
  if (socket !== undefined) {
    const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      end.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(end.worldRotation, socket.contact),
    );
    if (AutoMovieCoreVector3.distance(shown, socket.anchor) > TOLERANCE)
      return alternative;
  }
  return { pose: placed.pose, seed };
}
