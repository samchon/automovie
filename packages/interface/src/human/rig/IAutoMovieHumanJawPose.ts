/**
 * Mandible at the temporomandibular joints, millimetres at the incisors
 * (measured, Verkouteren 2022: the 18-year model for opening and lateral
 * excursion, the 6 to 18 mean for protrusion). The stickman turns the jaw about
 * its joint by the opening over the joint-to-chin distance; condylar gliding is
 * not modelled.
 */
export interface IAutoMovieHumanJawPose {
  /**
   * Interincisal opening, from 0 (closed) to 52.9 mm maximal active opening.
   *
   * Accepted range [0, 52.9].
   */
  opening?: number;

  /**
   * Protrusion of the lower incisors forward from rest, 0 to 8.5 mm.
   *
   * Accepted range [0, 8.5].
   */
  protrusion?: number;

  /**
   * Lateral excursion of the lower incisors: positive toward the person's left,
   * 10.35 mm each way.
   *
   * Accepted range [-10.35, 10.35].
   */
  lateralExcursion?: number;
}
