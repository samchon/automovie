import type { IAutoMovieRigCouplingSum } from "@automovie/interface";
import { declareDrive } from "./declareDrive";
import type { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";

/** A linear follower, including its signed direction and rest offset. */
export function declareDriveFollow(pair: Drive.IPair, ratio = 1, offset = 0): IAutoMovieRigCouplingSum {
  return declareDrive(pair, ratio, offset);
}
