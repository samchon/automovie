import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

export interface IPrepareHumanKeyedSupportContactSurface {
  part: IAutoMovieMotionHumanPreparedContact["part"];
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  region?: AutoMovieHumanoidRegion;
}
