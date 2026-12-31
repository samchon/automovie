import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieFrameBody } from "@automovie/interface";

/** A frame of a body: its root, or the named link or site. */
export function onBody(body: string, frame?: string): IAutoMovieFrameBody {
  return testInputs.onBody(body, frame);
}
