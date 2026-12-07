import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmWrestle,
} from "@automovie/interface";

export interface ITabletopRole {
  subject: string;
  side: AutoMovieHumanSide;
  support: IAutoMovieMotionHumanArmWrestle.IParamsPad;
}
