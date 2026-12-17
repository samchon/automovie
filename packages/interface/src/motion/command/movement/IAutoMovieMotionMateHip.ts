import type { IAutoMovieMotionHumanBody } from "../../human/body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanSheath } from "../../human/templates/interaction/IAutoMovieMotionHumanSheath";

/** A carrier hung at its wearer's hip, clear of the pelvis. */
export interface IAutoMovieMotionMateHip extends IAutoMovieMotionHumanSheath.IHang {
  /** A seat on the body. */
  readonly type: "hip";

  /** The wearer. */
  readonly body: Pick<IAutoMovieMotionHumanBody, "profile">;
}
