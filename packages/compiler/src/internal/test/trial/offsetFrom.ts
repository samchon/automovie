import * as testInputs from "@automovie/config/test-inputs";
import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A frame beside another one. */
export const offsetFrom: (
  from: IAutoMovieFrameReference,
  position: IAutoMovieVector3,
  rotation?: IAutoMovieQuaternion,
) => IAutoMovieFrameOffset = testInputs.offsetFrom;
