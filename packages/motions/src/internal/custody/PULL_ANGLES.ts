import type { IAutoMovieMotionHumanCustody } from "@automovie/interface";

import type { IHaulAngles } from "./IHaulAngles";

/** The angles of a pull by load (Lett and McGill 2006, figure 9). */
export const PULL_ANGLES: Readonly<
  Record<IAutoMovieMotionHumanCustody.IHaulLean["load"], IHaulAngles>
> = {
  light: { waist: 13.8, shoulder: 13.9 },
  moderate: { waist: 14.3, shoulder: 19.1 },
  heavy: { waist: 17.7, shoulder: 21.8 },
};
