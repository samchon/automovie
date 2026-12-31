/**
 * Width, depth and height describe each form's selected geometry in metres.
 * Mass records kilograms. The band table specifies the physical meaning of
 * each value for the kind. `bridge` is a spectacle nose bridge's width and
 * `lensHeight` the clear height of a spectacle lens. `visorLength` is how far a
 * cap's visor stands before its crown and `cuffHeight` a knitted cuff's height.
 * `wristDiameter` is the width and `wristDepth` the depth of the wrist a closed
 * watch strap circles, and `crownDiameter` a watch's winding crown. `minuteLength`
 * and `hourLength` are a watch's hands, `templeBend` how far behind the front a
 * temple bends, `templeHold` how far a hand takes it and `templeCut` its edges' cut,
 * and `browHeight` and `domeHeight` the rings of a helmet's shell.
 * A share is a ring's outline over the shell's rim. `headRound` is once round a
 * brimmed hat's crown and `brim` how far its brim stands out of the crown. They
 * give the hat's depth and width, or follow from them.
 */
export type WornPropDrawDimension =
  | "width"
  | "depth"
  | "height"
  | "headRound"
  | "brim"
  | "mass"
  | "thickness"
  | "holdShare"
  | "strapWidth"
  | "caseLength"
  | "bridge"
  | "lensHeight"
  | "visorLength"
  | "cuffHeight"
  | "wristDiameter"
  | "crownDiameter"
  | "wristDepth"
  | "crownReach"
  | "bezelDepth"
  | "minuteLength"
  | "hourLength"
  | "handWidth"
  | "handHeight"
  | "buckleWidth"
  | "buckleLength"
  | "buckleThickness"
  | "templeBend"
  | "templeHold"
  | "templeCut"
  | "templeHeight"
  | "tipHeight"
  | "noseHeight"
  | "padHeight"
  | "browHeight"
  | "domeHeight"
  | "browShare"
  | "domeShare"
  | "topShare";
