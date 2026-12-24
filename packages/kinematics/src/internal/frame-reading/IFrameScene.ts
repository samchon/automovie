import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** What frames are placed from. */
export type IFrameScene = Omit<AutoMovieKinematicsFrameReading.IProps, "frames">;
