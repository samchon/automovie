import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * The input of `solveHumanHoldSeat`: one span of a prop's grips and the read
 * it is solved for.
 */
export interface IHumanHoldSeat {
  /**
   * The performance's state.
   */
  state: IHumanPerformanceState;

  /**
   * The prop.
   */
  prop: string;

  /**
   * The prop's spans in film order.
   */
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[];

  /**
   * The span solved.
   */
  grip: IAutoMovieMotionHumanPerformanceState.IGrip;

  /** The just-completed flight's shared displayed endpoint, when already read. */
  flightEndpoint?: IAutoMovieRigidTransform;

  /**
   * The film second of the read the span is solved for, the visit a mounted
   * carrier's socket chain records.
   */
  time: number;

  /**
   * The socket chain's visits read so far.
   */
  path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[];
}
