import type { IKeyedSegmentArc } from "./IKeyedSegmentArc";
import type { IKeyedSegmentLaw } from "./IKeyedSegmentLaw";
import type { IKeyedSegmentLine } from "./IKeyedSegmentLine";

/** One authored segment with a stable identity key. */
export type IKeyedSegment =
  | IKeyedSegmentLine
  | IKeyedSegmentArc
  | IKeyedSegmentLaw;
