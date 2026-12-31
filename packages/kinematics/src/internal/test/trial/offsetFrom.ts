import * as testInputs from "@automovie/config/test-inputs";
import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A frame beside another one. */
export function offsetFrom(
  from: IAutoMovieFrameReference,
  position: IAutoMovieVector3,
  rotation?: IAutoMovieQuaternion,
): IAutoMovieFrameOffset {
  return testInputs.offsetFrom(from, position, rotation);
}
