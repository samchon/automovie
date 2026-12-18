import type { IModelArc } from "./IModelArc";

/** The steps a torus is drawn with. */
export interface IModelTorusDivision extends IModelArc {
  /** Straight segments over its arc. */
  readonly segments: number;

  /** Distance of the corners of its bent centre line from its axis, metres. */
  readonly reach: number;
}
