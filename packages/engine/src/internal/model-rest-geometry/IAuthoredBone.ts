import type { IAutoMovieBone } from "@automovie/interface";

/** A skeleton bone and its position in the authored bone list. */
export interface IAuthoredBone {
  bone: IAutoMovieBone;
  index: number;
}
