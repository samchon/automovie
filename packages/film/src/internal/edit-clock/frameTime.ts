import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import type { IRatio } from "./IRatio";
import { ratio } from "./ratio";

export function frameTime(
  frame: number,
  rate: IAutoMovieProductionFrameRate,
): IRatio {
  return ratio(
    BigInt(frame) * BigInt(rate.denominator),
    BigInt(rate.numerator),
  );
}
