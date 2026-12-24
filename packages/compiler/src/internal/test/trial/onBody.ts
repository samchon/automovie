import type { IAutoMovieFrameBody } from "@automovie/interface";

/** A frame of a body: its root, or the named link or site. */
export function onBody(body: string, frame?: string): IAutoMovieFrameBody {
  return { type: "body", body, ...(frame === undefined ? {} : { frame }) };
}
