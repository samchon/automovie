import type { IHingedArmScored } from "../hinged-arm-fit/IHingedArmScored";

/*
 * A legal candidate a placed pole's walk reached and its distance from the
 * pole, degrees (`AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsHingedArmArticulationProps.placed`).
 */
export interface IPlacedEdge {
  /*
   * The candidate at the pole or at the legality edge nearest it.
   */
  candidate: IHingedArmScored;

  /*
   * Degrees from the pole's swivel, 0 at the pole.
   */
  distance: number;
}
