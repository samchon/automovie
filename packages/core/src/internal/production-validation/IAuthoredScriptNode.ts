import { IAutoMovieScriptNode } from "@automovie/interface";

/**
 * The first declaration of a node id, preserving its authored diagnostic
 * location during one tree validation.
 */
export interface IAuthoredScriptNode {
  /**
   * Borrowed node kept by the first-declaration id index.
   */
  node: IAutoMovieScriptNode;

  /**
   * Its original tree-array position for field-located findings.
   */
  index: number;
}
