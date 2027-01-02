import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IMovementSource } from "./IMovementSource";

/**
 * Reject excluded mass-contact bearing and axle-force reading in Kinematics without weighing links.
 */
export function readMassContacts(
  _props: AutoMovieKinematicsContactReading.IProps,
  _lookup?: IMovementSource["lookup"],
): IAutoMovieStagingResult<
  readonly AutoMovieKinematicsMassMovement.IContact[],
  readonly AutoMovieKinematicsMassMovement.IContact[]
> {
  return {
    success: false,
    value: [],
    errors: [
      stagedFinding("AutoMovieKinematicsContactReading.read", {
        kind: "uncalculated",
        segments: [],
        value: null,
        expected: "Pure kinematic geometry without mass-contact bearing",
        reason: "Mass-contact bearing, friction-cone, and axle-force calculations are excluded from Kinematics.",
        fix: "Author contacts and attachments as geometric relations without mass-bearing loads.",
      }),
    ],
  };
}
