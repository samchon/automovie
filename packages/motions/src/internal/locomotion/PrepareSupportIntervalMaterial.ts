import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { PrepareSupportIntervalSite } from "./PrepareSupportIntervalSite";

/**
 * Bind an explicit retained contact to its material frame.
 */
export type PrepareSupportIntervalMaterial = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => PrepareSupportIntervalSite | undefined;
