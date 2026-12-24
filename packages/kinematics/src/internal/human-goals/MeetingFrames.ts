import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionFrameTargetMeeting as Meeting,
} from "@automovie/interface";

export type MeetingFrames = ReadonlyMap<number, ReadonlyMap<Meeting, Frame>>;
