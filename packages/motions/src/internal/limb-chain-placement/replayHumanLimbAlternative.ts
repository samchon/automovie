import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHingedArmSwivel,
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
  // The fitted endpoint may have moved under a joint limit. Project the
  // upper rotation onto the requested axis (ozz-animation 744eb9d99f60,
  // ComputeStartJoint) and select the bend branch at that distance.
  const seed: IAutoMovieSwivelSeed | null =
    AutoMovieCoreMotionKinematics.readFittedSeed(
      workspace,
      alternative.pose,
      target,
    );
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
  if (socket !== undefined) {
    const pivot: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      target,
      AutoMovieCoreQuaternion.rotateVector(socket.rotation, socket.contact),
    );
    if (AutoMovieCoreVector3.distance(pivot, socket.anchor) > TOLERANCE)
      return alternative;
  }
  const branch: number = seed.branch;
  function replay(swivel: number): IAutoMovieSeededChainFit | null {
    const placed: AutoMovieCoreMotionKinematics.IHingedChainPlacement | null =
      placer.place(request, swivel, branch);
    if (placed === null || placed.seed?.branch !== branch || placed.clamped ||
        placed.shortfall > 0 || placed.blocked > 0) return null;
    const end: IAutoMovieChainBone = workspace.effector(placed.pose);
    if (
      AutoMovieCoreVector3.distance(end.worldPosition, target) >
        AutoMovieCoreFilmTolerance.REFINEMENT ||
      (rotation !== undefined &&
        AutoMovieCoreQuaternion.angle(end.worldRotation, rotation) >
          (Math.PI / 180) * AutoMovieCoreRomTolerance)
    ) return null;
    if (socket !== undefined) {
      const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        end.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(end.worldRotation, socket.contact),
      );
      if (AutoMovieCoreVector3.distance(shown, socket.anchor) > TOLERANCE)
        return null;
    }
    return { pose: placed.pose, seed: { ...seed!, swivel } };
  }
  const direct: IAutoMovieSeededChainFit | null = replay(seed.swivel);
  if (direct !== null) return direct;
  // Tolani et al. (2000), section 3.3. Only a free pole can move to the
  // nearest admissible arc. The original fit already swept the full circle,
  // so refine only the two adjacent intervals about the projected pole.
  if (props.placed) return alternative;
  const step: number = AutoMovieCoreHingedArmSwivel.STEP;
  let best: IAutoMovieSeededChainFit = alternative;
  let distance: number = Infinity;
  for (const sign of [-1, 1]) {
    let hi: number = step;
    let lo: number = 0;
    let candidate: IAutoMovieSeededChainFit | null = replay(
      seed.swivel + sign * hi,
    );
    if (candidate === null) continue;
    while (hi - lo > AutoMovieCoreHingedArmSwivel.RESOLUTION) {
      const mid: number = (lo + hi) / 2;
      const trial: IAutoMovieSeededChainFit | null = replay(
        seed.swivel + sign * mid,
      );
      if (trial === null) lo = mid;
      else {
        hi = mid;
        candidate = trial;
      }
    }
    if (hi < distance) {
      best = candidate;
      distance = hi;
    }
  }
  return best;
}

interface IReplaySocket {
  anchor: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}
