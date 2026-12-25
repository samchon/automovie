/**
 * The free dimensions, metres unless stated:
 *
 * - `length`: overall, along `+Y`.
 * - `shaftDiameter`: the shaft the hands wrap, on a fishing rod its handle; an
 *   axe's follows from its handle's mass instead, and a handspike's from its
 *   tapers.
 * - `upperGripHeight`, `lowerGripHeight`: a broom's or mop's two hand places
 *   above the floor it stands on.
 * - `headHeight`, `headDepth`: a broom's head from the floor to the foot of its
 *   shaft or a mop's pad, and across the sweep; `bristle`: the bristles' part of
 *   that height, `tuft` and `tuftPitch`: how thick a tuft of them is and how far
 *   the next one stands; `swivel`: how far a mop's pad tilts either way, degrees,
 *   `crossSize` and `crossHeight`: the cross it turns on and its middle above the
 *   pad, `footWidth` and `footHeight`: the plate under that cross.
 * - `bladeHeight`, `gripHeight`: a shovel's blade and the run of its D grip;
 *   `sheet`: the blade's thickness, `dish`: how far its sides stand before its
 *   middle, `step`: how far its tread stands out behind it; `forkHeight`: how far
 *   the yoke of its D grip spreads before its arms run straight, `armThickness`
 *   and `armDepth`: an arm of it across the bar and through the yoke,
 *   `barDiameter`: the cross bar a hand holds.
 * - `gripLength`, `blankDiameter`: a fishing rod's handle and its blank.
 * - `edge`: an axe's cutting edge, along `+Y`, which is the head's height.
 * - `headLength`: an axe head from its poll to its edge, along `+Z`.
 * - `headThickness`, `bitThickness`: an axe head's at its poll and at its edge;
 *   `cheekLength`: how far from the poll it stays that thick.
 * - `bow`: how far the middle of an axe's handle stands before the line between
 *   its ends, toward the edge.
 * - `headMass`: an axe head's mass, kilograms, its share of the whole placing
 *   the balance.
 * - `rammerLength`, `rammerDiameter`, `spongeLength`, `spongeDiameter`: a sponge
 *   and rammer's two wooden heads, `loops` the woollen sponge's loops round the
 *   sponge head and `woolMass` its weight, kilograms.
 * - `neckDiameter`: a rammer head's or a worm's neck.
 * - `ironLength`, `socketLength`, `socketDiameter`, `ironMass`: a worm's iron
 *   from its points to the top of its socket, the socket with its neck, the
 *   socket's width at its top and the iron's weight, kilograms;
 *   `coilDiameter`: the circle round its two branches, `branchDiameter`: a
 *   branch where it leaves the neck.
 * - `footLength`: a handspike's conical part; `lowerDiameter`,
 *   `largestDiameter`, `upperDiameter`: its foot's end, its widest place and its
 *   upper end; `stopHeight`, `stopReach`: its iron stop's far side above the
 *   lower end, and how far the stop stands out.
 * - `pouchLength`, `pouchWidth`: a sling's pouch.
 * - `width`: a head's or blade's width; an atlatl's at its spur end.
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
  | "headHeight"
  | "headDepth"
  | "bristle"
  | "tuft"
  | "tuftPitch"
  | "swivel"
  | "crossSize"
  | "crossHeight"
  | "footWidth"
  | "footHeight"
  | "bladeHeight"
  | "gripHeight"
  | "sheet"
  | "dish"
  | "step"
  | "forkHeight"
  | "armThickness"
  | "armDepth"
  | "barDiameter"
  | "gripLength"
  | "blankDiameter"
  | "edge"
  | "pollInset"
  | "headLength"
  | "headThickness"
  | "bitThickness"
  | "cheekLength"
  | "bow"
  | "headMass"
  | "rammerLength"
  | "rammerDiameter"
  | "neckDiameter"
  | "spongeLength"
  | "spongeDiameter"
  | "loops"
  | "woolMass"
  | "ironLength"
  | "socketLength"
  | "socketDiameter"
  | "coilDiameter"
  | "branchDiameter"
  | "ironMass"
  | "footLength"
  | "lowerDiameter"
  | "largestDiameter"
  | "upperDiameter"
  | "stopHeight"
  | "stopReach"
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
