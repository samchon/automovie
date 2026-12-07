import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
} from "@automovie/interface";

import { humanSegmentScalingSpread } from "../../kinematics/segment-scaling/humanSegmentScalingSpread";
import type { IHumanF1SegmentLengthsAxesResult } from "./IHumanF1SegmentLengthsAxesResult";
import { humanF1SegmentLengthsAxes } from "./humanF1SegmentLengthsAxes";
import { humanF1SegmentLengthsRatios } from "./humanF1SegmentLengthsRatios";

/**
 * How much the foot's own spread stretches a direction that stands on it.
 *
 * A toe's sections are carried by the foot's spread, as its first joint is. MakeHuman's foot breadth target
 * (`feet/l-foot-scale-horiz-decr.target`) is one lateral scale of the foot with its toes: a linear field fits its 1143 displacements
 * within 0.0117 of their 0.084 rms, the rest being its fade above the ankle, and its length target fits within 2 %. Left at their own
 * size, toes 10 % closer together ran into each other.
 *
 * @param fields The person's lengths.
 * @param direction The unit direction, in the foot's frame.
 * @returns The stretched direction's length; exactly one at f1's lengths.
 */
export function humanF1SegmentLengthsStretch(fields: IAutoMovieHumanF1SegmentLengths.IFields, direction: AutoMovieVector3Tuple): number {
  const k = humanF1SegmentLengthsRatios(fields);
  const [along, across]: IHumanF1SegmentLengthsAxesResult["foot"] = humanF1SegmentLengthsAxes().foot;
  return k.footLength === 1 && k.footBreadth === 1
    ? 1
    : Math.hypot(
        ...humanSegmentScalingSpread(along, across, k.footLength, k.footBreadth)(direction),
      );
}
