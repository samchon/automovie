import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import type { HUMAN_PROP_ADMISSION } from "./HUMAN_PROP_ADMISSION";

/** A check returns the first rejected film second, or nothing on success. */
export interface IHumanAdmissionReader extends IAutoMovieMotionHumanPropReader {
  [HUMAN_PROP_ADMISSION]?: (
    check: (reader: IAutoMovieMotionHumanPropReader) => number | undefined,
  ) => number | undefined;
}
