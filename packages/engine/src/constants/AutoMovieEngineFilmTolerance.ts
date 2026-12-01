/**
 * The tolerances a film needs, one owner for every law, planner and check.
 *
 * The product is a film, not a physics simulation: a frame shows a body to
 * about a millimetre, so a solve refines no finer than a camera resolves and a
 * check reads what a camera would show, visible interpenetration beyond the
 * skin's give, a contact held where it is shown, a joint within its range and
 * natural motion (campaign #4329, the user's standing rules of 2026-12-01 and
 * the integrator's decisions on them). A refinement stops at `REFINEMENT` or
 * `REFINEMENT_ANGLE`; a contact site is placed within `SITE` and
 * `SITE_ATTITUDE`; the body against itself is graded within `SELF`; a part
 * against a rigid object within `RIGID`; a planted foot within `SLIP`; a
 * joint centre's step between frames within `JUMP`; a joint's range within
 * `RANGE`. A value a source measures for one case keeps its own constant, such
 * as a hand's pad on a grip (`HumanGrip.PAD` in `@automovie/motions`), and the
 * solver's joint resolution stays `AutoMovieEngineRomTolerance`.
 */
export namespace AutoMovieEngineFilmTolerance {
  /**
   * The resolution a refinement of a position stops at, metres: 1 mm, about
   * what a frame shows of a body.
   */
  export const REFINEMENT: number = 0.001;

  /**
   * The resolution a refinement of an angle stops at, degrees: half a degree,
   * which moves a hand at the end of an arm by about 6 mm and a thigh's front
   * against the abdomen by about 2 mm.
   */
  export const REFINEMENT_ANGLE: number = 0.5;

  /**
   * How far a contact site may lie from where it is held, metres: 5 mm.
   */
  export const SITE: number = 0.005;

  /**
   * How far a contact site's attitude may turn from where it is held,
   * degrees: 5.
   */
  export const SITE_ATTITUDE: number = 5;

  /**
   * How deep two parts of one body may press into each other and still rest
   * in contact, metres: the depth a pressed human skin gives, 10 mm. Deeper,
   * one passes through the other. `AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE`
   * is this value.
   */
  export const SELF: number = 0.01;

  /**
   * How deep a part may press into a rigid object and still rest on it,
   * metres: 2 mm.
   */
  export const RIGID: number = 0.002;

  /**
   * How far a planted foot may slide while planted, metres: 5 mm, the planted
   * foot's slip bound; a sliding planted foot is what an eye catches.
   */
  export const SLIP: number = 0.005;

  /**
   * How far a joint centre may step between frames beyond its own motion,
   * metres: 5 mm.
   */
  export const JUMP: number = 0.005;

  /**
   * The degrees past a joint's range of motion read as within it: 1.
   */
  export const RANGE: number = 1;
}
