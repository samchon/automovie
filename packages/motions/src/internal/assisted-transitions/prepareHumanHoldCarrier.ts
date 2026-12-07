import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPerformanceBones } from "../human-performance-reading/prepareHumanPerformanceBones";
import { prepareHumanPerformanceHand } from "../human-performance-reading/prepareHumanPerformanceHand";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import { prepareSocket } from "./prepare-human-hold-carrier/prepareSocket";

/**
 * The carrier of one span: a worn span rides its bone, a mounted one the other
 * prop's socket, a held one its hand's grip socket, on the span's hand
 * trajectory where the performance has prepared it and as the performance
 * displays it before. The span fixes the bone, the socket's prop and, for a prop
 * that never articulates, the socket itself.
 *
 * A mounted span reads its socket's prop with the read's visits handed on, so a
 * chain that returns to a prop at the same second is refused by the prop's read.
 */
export function prepareHumanHoldCarrier(
  self: IHumanPerformanceState,
  w: IAutoMovieMotionHumanPerformanceState.IGrip,
): IHumanHoldCarrier {
  if (w.mount !== undefined) return prepareSocket(self, w.mount);
  const { subject, side, bone } = w;
  if (bone === undefined) {
    const prepared: typeof w.hand = w.hand;
    if (prepared !== undefined)
      return (t, _own, _path, carrierBones): IAutoMovieRigidTransform =>
        prepared(t, carrierBones);
    const handOf: ReturnType<typeof prepareHumanPerformanceHand> =
      prepareHumanPerformanceHand(self, subject, side);
    return (t, _own, _path, carrierBones): IAutoMovieRigidTransform =>
      (w.hand ?? handOf)(t, carrierBones);
  }
  const requested: readonly AutoMovieHumanoidBone[] = [bone];
  const index: number = AutoMovieEngineBoneIndex[bone];
  const shown: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(self, subject, requested);
  return (t, _own, _path, carrierBones): IAutoMovieRigidTransform => {
    const carried: IAutoMovieResolvedBone | undefined =
      carrierBones?.(t, subject, index)?.[index];
    const worn: IAutoMovieResolvedBone =
      carried === undefined ? shown(t)[index]! : carried;
    return { position: worn.worldPosition, rotation: worn.worldRotation };
  };
}
