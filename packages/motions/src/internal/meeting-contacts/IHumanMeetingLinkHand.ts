import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A hand, its rigid surface, and the receiving region it rides. */
export interface IHumanMeetingLinkHand {
  effector: Extract<IAutoMovieMotionHumanMeeting.ILinkHold["effector"], { type: "hand" }>;
  kind: IAutoMovieMotionHumanMeeting.ILinkHold["kind"];
  bone: "leftHand" | "rightHand";
  local: IAutoMovieVector3;
  region: AutoMovieHumanoidRegion | undefined;
  site: AutoMovieHumanoidRegion;
  surface: IAutoMovieHumanoidSurfaces.IFrame;
  target: IAutoMovieMotionFrameTargetSite;
  input: string;
  axis: string;
}
