import type {
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanGrasp,
} from "@automovie/interface";

import type { GraspTrial } from "./GraspTrial";
import type { IFitted } from "./IFitted";

/** A fixed stroke can pass its scalar judgement to the settled action. */
export interface IStrokeKey extends IAutoMovieMotionHumanGrasp.IKey {
  /** A rating already requested by this candidate's tool preview. */
  trial?: { read: GraspTrial; score: Pick<IFitted, "miss" | "departure" | "judged"> };
  measure?: (
    fit: () => IFitted,
    reference: IAutoMovieHumanLimbReference,
  ) => Pick<IFitted, "miss" | "departure" | "judged">;
}
