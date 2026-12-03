import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/** The `body` argument of `armRadii`. */
export interface IHumanWeaponGirthArmRadiiBody {
  measure: Pick<
    IAutoMovieMotionHumanBody["measure"],
    "upperArmRadius" | "forearmRadius"
  >;
}
