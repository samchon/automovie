import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanTipDomeParams } from "../tip-dome/IHumanTipDomeParams";

/** One unburied digit, in the desired surface assembly order. */
export interface IHumanDigitRay {
  /** Carrier of the ray's proximal segment. */
  readonly limb: "arm" | "leg";
  /** Whether the ray joins the end fan or leaves the side of the limb. */
  readonly knuckle: boolean;
  /** Path, wall and pole in the same material chart as the root. */
  readonly family: IAutoMovieHumanConicLoft.IFamily;
  /** Dimensionless shape and sampling policy of the distal pad. */
  readonly dome: IHumanTipDomeParams;
}
