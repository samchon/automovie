import type {
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanDrinkingArm,
} from "@automovie/interface";

export interface IHumanDrinkingArmObservation extends IAutoMovieMotionHumanDrinkingArm.IArm {
  reference?: IAutoMovieHumanLimbReference;
}
