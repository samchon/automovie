import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

export function isDeliveryRatio(
  value: unknown,
): value is IAutoMovieDeliveryContentAudit.Ratio {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    Number.isSafeInteger(value[0]) &&
    value[0] > 0 &&
    Number.isSafeInteger(value[1]) &&
    value[1] > 0
  );
}
