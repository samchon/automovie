import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IDigit } from "./IDigit";

/** One authored digit of a key, bound to its digit and target reader. */
export interface ISequenceDigit {
  digit: IDigit;
  authored: IAutoMovieMotionHumanHand.ISequenceDigit;
  axis: string;
  at?: (t: number) => IAutoMovieRigidTransform;
}
