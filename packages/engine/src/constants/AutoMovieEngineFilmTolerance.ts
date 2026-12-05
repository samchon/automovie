/**
 * Film-scale tolerances shared by every law, planner and check.
 *
 * A frame resolves a body to about a millimetre, so a solve refines no finer
 * and a check grades what a camera shows. Read these bounds here, never from a
 * local constant. A value measured for one case keeps its own constant, and the
 * solver's joint resolution stays `AutoMovieEngineRomTolerance`.
 */
export namespace AutoMovieEngineFilmTolerance {
  /** Position refinement resolution, in metres. */
  export const REFINEMENT: number = 0.001;

  /**
   * Angle refinement resolution, in degrees.
   *
   * Half a degree moves a hand at the end of an arm about 6 mm.
   */
  export const REFINEMENT_ANGLE: number = 0.5;

  /** Distance a contact site may lie from where it is held, in metres. */
  export const SITE: number = 0.005;

  /** Angle a contact site may turn from its held attitude, in degrees. */
  export const SITE_ATTITUDE: number = 5;

  /**
   * Depth two parts of one body may press together and still rest, in metres.
   *
   * It is the give of pressed human skin;
   * `AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE` equals it.
   */
  export const SELF: number = 0.01;

  /** Depth a part may press into a rigid object and still rest, in metres. */
  export const RIGID: number = 0.002;

  /** Distance a planted foot may slide while planted, in metres. */
  export const SLIP: number = 0.005;

  /**
   * Distance a joint centre may step between frames, in metres.
   *
   * The step is measured beyond the joint's own motion.
   */
  export const JUMP: number = 0.005;

  /** Degrees past a joint's range of motion still read as within it. */
  export const RANGE: number = 1;
}
