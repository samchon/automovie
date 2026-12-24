import type {
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** A frame beside another one. */
export function offsetFrom(
  from: IAutoMovieFrameReference,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = TRIAL_ORIGIN.rotation,
): IAutoMovieFrameOffset {
  return { type: "offset", from, by: { position, rotation } };
}
