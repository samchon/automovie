import type {
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export type MeetingFrames = ReadonlyMap<number, ReadonlyMap<Meeting, Frame>>;
