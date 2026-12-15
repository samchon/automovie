import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IEquineJumpFlight } from "../equine-flight/IEquineJumpFlight";
import type { prepareWeightEquineTuck } from "../equine-footing/prepareWeightEquineTuck";
import type { IQuadrupedStridePlanPlan } from "./IQuadrupedStridePlanPlan";
import type { stancesQuadrupedHoofTrack } from "./stancesQuadrupedHoofTrack";

/**
 * The ride's shared inputs to every hoof's goal reader.
 */
export interface IQuadrupedSwingGoalTrack {
  species: AutoMovieArchetypeQuadruped.ISpecies;
  withers: number;
  strides: IQuadrupedStridePlanPlan;
  stance: ReturnType<typeof stancesQuadrupedHoofTrack>;
  departure: AutoMovieArchetypeTrajectory.IState | undefined;
  worldAnchors: boolean;
  ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined;
  trial: boolean;
  flight: IEquineJumpFlight | undefined;
  takeoff: number;
  landing: number;
  shown: (seconds: number) => AutoMovieArchetypeTrajectory.IState;
  liveLean: boolean;
  tuckWeight: ReturnType<typeof prepareWeightEquineTuck>;
}
