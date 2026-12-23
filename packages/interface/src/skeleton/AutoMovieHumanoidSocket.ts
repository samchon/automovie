/**
 * Closed vocabulary of contact frames on a humanoid body: a point with an
 * outward normal and a forward direction on one bone's collision shapes.
 *
 * - `palm*`: palm centre, normal out of the palm, forward along the fingers. -
 * `grip*`: centre of a closed hand's grasp, forward along the fingers. -
 * `fist*`: front of the closed fist over the knuckles. - `heel*`, `ball*`,
 * `toe*`: sole under the heel, the metatarsophalangeal joints and the toe tip;
 * normal down. - `sole*`: sole centre, normal down, forward toward the toes. -
 * `instep*`: the dorsum of the foot over the metatarsals, midway from the
 * ankle to the toe joint, where a kick drives with the laces; normal up,
 * forward toward the toes. -
 * `seat`: under the ischial tuberosities, normal down. - `back`: posterior
 * trunk centre, normal backward.
 *
 * Paired sockets carry their side. The engine resolves each from the profile;
 * the list grows additively.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export type AutoMovieHumanoidSocket =
  | "palmLeft"
  | "palmRight"
  | "gripLeft"
  | "gripRight"
  | "fistLeft"
  | "fistRight"
  | "heelLeft"
  | "heelRight"
  | "ballLeft"
  | "ballRight"
  | "toeLeft"
  | "toeRight"
  | "soleLeft"
  | "soleRight"
  | "instepLeft"
  | "instepRight"
  | "seat"
  | "back";
