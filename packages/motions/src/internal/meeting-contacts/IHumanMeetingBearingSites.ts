import type { IAutoMovieHumanoidSurfaces, AutoMovieHumanoidRegion, IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

export interface IHumanMeetingBearingSites {
  local: IAutoMovieHumanoidSurfaces.IFrame;
  receiving: IAutoMovieHumanoidSurfaces.IFrame;
  region: AutoMovieHumanoidRegion;
  contact: IAutoMovieMotionHumanPreparedContact;
}
