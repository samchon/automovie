import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";

/** The services by which `frameMotion` reads a movement outside of a compilation. Nothing is recorded. */
export const FRAME_MOTION_PASSES = {
  sweepTree: AutoMovieKinematicsTreeSweep.sweep,
  placeFrames: AutoMovieKinematicsFrameReading.place,
  prepareSurfaces: <T>(stage: T): T => stage,
};
