/**
 * Panel width along X, length along Z and thickness along Y in metres. A pen
 * uses length and barrel diameter as `thickness`, and a click pen adds the
 * length, diameter and travel of its button. A pen's point is `pointLength` long
 * and ends `tipDiameter` wide; `pinch` is a pen's hold from its tip and a loose
 * sheet's from its near edge. A book has a turning `leaf` and a `cover`, each a
 * thickness. A clipboard adds the sizes of its clip, which
 * `AutoMovieArchetypeClipboard.IClip` states. Mass is in kilograms.
 */
export type StationeryDrawDimension =
  | "width"
  | "length"
  | "thickness"
  | "mass"
  | "leaf"
  | "cover"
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
  | "clipKick"
  | "clipThickness";
