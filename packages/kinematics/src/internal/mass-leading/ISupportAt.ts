import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMovement } from "../leg-solving/IMovement";
import type { readMass } from "./readMass";

/** A common mass and what bears it. */
export interface ISupportAt {
  readonly record: IMovement.IMass;
  readonly support: AutoMovieKinematicsMassSupport.ISupport;
  readonly centre?: ReturnType<typeof readMass>;
}
