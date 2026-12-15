import type { IAutoMovieHumanLimbReference, IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import type { IFitted } from "./IFitted";

/** A fixed stroke can pass its scalar judgement to the settled action. */
export interface IStrokeKey extends IAutoMovieMotionHumanGrasp.IKey {
  measure?: (
    fit: () => IFitted,
    reference: IAutoMovieHumanLimbReference,
  ) => Pick<IFitted, "miss" | "departure" | "judged">;
}
