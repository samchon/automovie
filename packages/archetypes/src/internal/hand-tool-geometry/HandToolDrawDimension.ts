/**
 * Overall length, handle diameter, blade or shank length, knife blade width
 * and ladle bowl diameter in metres. Mass is in kilograms.
 *
 * Every one below is a length in metres that has a value where its author states
 * none:
 *
 * - `gripLength`: the longest run the hand holds.
 * - `sheet`: thickness of a saw's blade, a fork's plate and a bowl's wall.
 * - `bladeThickness`: a knife's back.
 * - `tineLength`: a fork's tines within its `blade`.
 * - `bowlWidth`, `bowlDepth`: a spoon's or ladle's bowl across and down.
 * - `hook`: radius of a ladle's hook to the middle of its wire.
 * - `headHeight`, `headWidth`, `headSpan`: a hammer's head along the shaft,
 *   across it and from its face to the end of its claw or ball, which takes
 *   `peenLength` of it.
 * - `shankDiameter`, `tipLength`, `tipThickness`: a screwdriver's shank and the
 *   flat blades of its point.
 * - `toothDepth`: a saw's teeth within its `bladeWidth`.
 * - `wire`, `ring`, `pointLength`: a priming wire's thickness, its ring across
 *   and its sharpened end.
 */
export type HandToolDrawDimension =
  | "length"
  | "gripDiameter"
  | "gripLength"
  | "blade"
  | "bladeWidth"
  | "bladeThickness"
  | "sheet"
  | "tineLength"
  | "bowl"
  | "bowlWidth"
  | "bowlDepth"
  | "hook"
  | "headHeight"
  | "headWidth"
  | "headSpan"
  | "peenLength"
  | "shankDiameter"
  | "tipLength"
  | "tipThickness"
  | "toothDepth"
  | "wire"
  | "ring"
  | "pointLength"
  | "headMass"
  | "mass";
