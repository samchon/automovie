import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPoseFrames } from "./IPoseFrames";

/** The list and map projections of an already composed demand. */
export interface IPoseFrameReaders {
  list: (frames: IPoseFrames) => IAutoMovieResolvedBone[];
  map: (frames: IPoseFrames) => IAutoMovieResolvedBones;
}

