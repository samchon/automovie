import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";


/*
 * Physical value, first and second derivatives of one actual section frame.
 */
export type ConstructionBoundaryFrameJets = readonly [
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionFrame,
];
