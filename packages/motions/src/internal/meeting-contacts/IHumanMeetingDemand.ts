import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionMeetingKind,
} from "@automovie/interface";

/** Only built-in surface readers declare their complete entry-frame demand. */
export interface IHumanMeetingDemand extends IAutoMovieMotionMeetingKind {
  entryBones?: (
    body: IAutoMovieMotionHumanBody,
    role: string,
  ) => readonly AutoMovieHumanoidBone[] | undefined;
}
