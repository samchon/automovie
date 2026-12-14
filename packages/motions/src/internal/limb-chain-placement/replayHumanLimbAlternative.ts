import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieChainBone,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the winning bend's swivel in the fit frame and try it at the original
 * target. Only a fresh, unclamped hinge placement can supply the playback
 * pose. The free-plane score alone says nothing about body clearance.
 */
export function replayHumanLimbAlternative(
  workspace: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
  target: IAutoMovieVector3,
  alternative: IAutoMovieSeededChainFit,
): IAutoMovieSeededChainFit {
  const { props } = workspace.chain;
  const seed: IAutoMovieSwivelSeed | null =
    AutoMovieCoreMotionKinematics.readFittedSeed(workspace, alternative.pose);
  if (seed === null) return alternative;
  const placed: AutoMovieCoreMotionKinematics.IHingedChainPlacement | null =
    workspace.placer.place(
      {
        ...props,
        target,
        near: { ...seed, prescribed: true, tolerance: AutoMovieCoreRomTolerance },
      },
      seed.swivel,
      seed.branch,
    );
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
    (props.effectorRotation !== undefined &&
      AutoMovieCoreQuaternion.angle(end.worldRotation, props.effectorRotation) >
        (Math.PI / 180) * AutoMovieCoreRomTolerance)
  )
    return alternative;
  return { pose: placed.pose, seed };
}
