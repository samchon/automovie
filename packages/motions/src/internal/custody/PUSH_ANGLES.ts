import type { IAutoMovieMotionHumanCustody } from "@automovie/interface";

import type { IHaulAngles } from "./IHaulAngles";

/** The angles of a push by load (Lett and McGill 2006, figure 9). */
export const PUSH_ANGLES: Readonly<
  Record<IAutoMovieMotionHumanCustody.IHaulLean["load"], IHaulAngles>
> = {
  light: { waist: 7.2, shoulder: 7.0 },
  moderate: { waist: 14.3, shoulder: 17.4 },
  heavy: { waist: 18.7, shoulder: 25.1 },
};
