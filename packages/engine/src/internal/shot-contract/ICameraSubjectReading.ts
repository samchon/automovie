import type { IAutoMovieSubjectBox } from "@automovie/interface";

import type { INodeReading } from "./INodeReading";
import type { SampleObjects } from "./SampleObjects";

/**
 * One camera subject's prepared placement, and the scene nodes whose
 * object-motion channels placing it reads; none for a formation or an absent
 * node.
 */
export interface ICameraSubjectReading {
  nodes: readonly INodeReading[];
  placement: (t: number, sampleObjects?: SampleObjects) => () => IAutoMovieSubjectBox;
}
