import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMember as IManoeuvreCrossingsMember } from "./manoeuvre-crossings/IMember";

/**
 * A part's way: its member, where it is at a time after the word, the places
 * it starts and ends on, and the time after the word it ends at.
 */
export interface ICrossingWalker {
  member: IManoeuvreCrossingsMember;
  where: (t: number) => IAutoMovieVector3;
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
  end: number;
}
