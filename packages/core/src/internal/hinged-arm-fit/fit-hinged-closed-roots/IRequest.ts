import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieQuaternion,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import type { IScore as IFitHingedClosedRootsScore } from "./IScore";

/**
 * One target's request.
 */
export interface IRequest {
  /**
   * The target's prepared swivel geometry: its hinge branches and each
   * branch's upper and lower rotation by swivel.
   */
  geometry: IAutoMovieHingedArmSwivel.IPreparedTarget;

  /**
   * The continuation seed, when the fit continues one.
   */
  near: IAutoMovieSwivelNear | undefined;

  /**
   * The requested effector rotation in the model frame, as the general
   * search's root reading takes it.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The candidate's reading by its bone-local upper and lower rotations.
   */
  score: (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ) => IFitHingedClosedRootsScore | null;

  /**
   * The exact displayed rotation error, degrees, of a candidate, given its
   * completed prefix `(upper world * upper) * fixed lower frame`.
   */
  error: (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    above: IAutoMovieQuaternion,
  ) => number;
}
