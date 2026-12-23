/**
 * The free dimensions, metres unless stated:
 *
 * - `length`: overall, along `+Y`.
 * - `shaftDiameter`: the shaft the hands wrap; an axe's follows from its
 *   handle's mass instead, and a handspike's from its read tapers.
 * - `upperGripHeight`, `lowerGripHeight`: a broom's or mop's two hand places
 *   above the floor it stands on.
 * - `edge`: an axe's cutting edge, along `+Y`, which is the head's height.
 * - `headLength`: an axe head from its poll to its edge, along `+Z`.
 * - `headMass`: an axe head's mass, kilograms, its share of the whole placing
 *   the balance.
 * - `pouchLength`, `pouchWidth`: a sling's pouch.
 * - `width`: an atlatl's width at its spur end.
 * - `spurSetback`: an atlatl's spur from its far end; `gripSetback`: where its
 *   handle proper begins from the butt; `spurRise`: the spur's point above the
 *   shaft's face, `spurLength`: from its point to its root, `spurWidth`: across.
 * - `mass`: kilograms.
 */
export type LongImplementDrawDimension =
  | "length"
  | "shaftDiameter"
  | "upperGripHeight"
  | "lowerGripHeight"
  | "edge"
  | "pollInset"
  | "headLength"
  | "headMass"
  | "pouchLength"
  | "pouchWidth"
  | "width"
  | "spurSetback"
  | "gripSetback"
  | "spurRise"
  | "spurLength"
  | "spurWidth"
  | "loop"
  | "knot"
  | "thickness"
  | "crossbar"
  | "mass";
