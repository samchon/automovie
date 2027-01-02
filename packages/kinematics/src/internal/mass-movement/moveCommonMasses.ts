import type {
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { tellMass } from "./tellMass";

/**
 * Reject excluded gravity, mass, and contact-equilibrium dynamics in Kinematics.
 *
 * Pure animation authors root and joint motion through timed curves, targets, and attachments
 * rather than mass-driven dynamics simulation.
 */
export function moveCommonMasses(
  { groups }: AutoMovieKinematicsMassMovement.IProps,
  _work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer, AutoMovieKinematicsMassMovement.IAnswer> {
  return {
    success: false,
    value: {
      groups: groups.map(({ wishes }) => ({
        masses: [],
        missed: new Float64Array(wishes.length),
        held: wishes.map(() => new Int32Array()),
      })),
    },
    errors: [
      tellMass(
        "uncalculated",
        null,
        "Authored curves, spatial targets, and relative-frame attachments",
        "Gravity, mass, and contact-equilibrium dynamics simulation is excluded from Kinematics.",
        "Author root and joint motion with curves, targets, and attachments instead of mass movement.",
      ),
    ],
  };
}
