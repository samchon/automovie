import type {
  IAutoMovieCompilerReader,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";

/** Read a motion at one second and side. */
export type ReadMotion = IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample>["read"];
