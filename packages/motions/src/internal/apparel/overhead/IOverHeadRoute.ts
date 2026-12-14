import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IOverHeadRoute {
  entry: IAutoMovieRigidTransform;
  /** Lift normal to the crown before passing a blocked rim over the head. */
  raised?: IAutoMovieRigidTransform;
  /** Lengths in metres before and after the optional change of direction. */
  rise: number;
  traverse: number;
  lifted: IAutoMovieRigidTransform;
  placed: IAutoMovieRigidTransform;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  hold: IAutoMovieAffordance;
  brace: IAutoMovieAffordance;
  bothHeld: boolean;
}
