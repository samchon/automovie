/**
 * Panel width along X, length along Z and thickness along Y in metres. A pen
 * uses length and barrel diameter as `thickness`, and a click pen adds the
 * length, diameter and travel of its button. A pen's point is `pointLength` long
 * and ends `tipDiameter` wide; `pinch` is the hold's distance from the tip. A clipboard adds the sizes of its
 * clip, which `AutoMovieArchetypeClipboard.IClip` states. Mass is in kilograms.
 */
export type StationeryDrawDimension =
  | "width"
  | "length"
  | "thickness"
  | "mass"
  | "leaf"
  | "pointLength"
  | "tipDiameter"
  | "pinch"
  | "clickLength"
  | "clickDiameter"
  | "clickTravel"
  | "clipWidth"
  | "clipLength"
  | "clipRise"
  | "clipTail"
  | "clipThickness";
