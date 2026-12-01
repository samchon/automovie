import { IAutoMovieBone } from "@automovie/interface";

/** A skeleton bone and its position in the authored bone list. */
export interface ISkeletonRestFramesByNameEntry {
  bone: IAutoMovieBone;
  index: number;
}
