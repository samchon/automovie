import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";

/** The movement of one group, with all that is wrong with it. */
export interface IMovedMass {
  readonly movement: AutoMovieKinematicsMassMovement.IMovement;
  readonly findings: readonly StagedFinding[];
}
