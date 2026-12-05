import type {
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A span's carrier frame at a film second: the hand's grip socket, the bone it
 * is worn on or the other prop's socket it is mounted on
 * (`prepareHumanHoldCarrier`).
 */
export interface IHumanHoldCarrier {
  /**
   * Parameter t: Film seconds.
   * Parameter supplied: The performer reading the prop and their own bones,
   * for a socket on a prop they carry.
   * Parameter path: The socket samples the read is inside, its own included.
   * Parameter carrierBones: The current authored display sample, when available.
   * Returns: The carrier's world frame.
   */
  (
    t: number,
    supplied: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
    carrierBones?: IAutoMovieMotionHumanPerformanceState.ICarrierBones,
  ): IAutoMovieRigidTransform;
}
