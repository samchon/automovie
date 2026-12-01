import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/** The `body` argument of `legRadii`. */
export interface IHumanWeaponGirthLegRadiiBody {
  measure: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "thighRadius" | "shankRadius" | "ankleHeight"
  >;
}
