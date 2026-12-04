import type { AutoMovieVector3Tuple, IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";
import { AutoMovieHumanSegmentScaling } from "../../../generation/AutoMovieHumanSegmentScaling";

import { axes } from "./axes";
import { ratios } from "./ratios";
import type { IAxesResult } from "./IAxesResult";

export function stretch(fields: IAutoMovieHumanF1SegmentLengths.IFields, direction: AutoMovieVector3Tuple): number {
  const k = ratios(fields);
  const [along, across]: IAxesResult["foot"] = axes().foot;
  return k.footLength === 1 && k.footBreadth === 1
    ? 1
    : Math.hypot(
        ...AutoMovieHumanSegmentScaling.spread(along, across, k.footLength, k.footBreadth)(direction),
      );
}
