import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { positiveInteger } from "./positiveInteger";

export function isRatio(
  value: unknown,
): value is IAutoMovieDeliveryContentAudit.Ratio {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    positiveInteger(value[0]) &&
    positiveInteger(value[1])
  );
}
