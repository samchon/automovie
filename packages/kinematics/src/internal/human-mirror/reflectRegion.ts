import { isRecord } from "./isRecord";
import { negateQuantity } from "./negateQuantity";
import { reflectMeasure } from "./reflectMeasure";

/**
 * Reflect the region that a contact may move or miss in: a freedom, or a
 * tolerance of a point or a turn. Directions reflect, turns about them change
 * sign, and a box exchanges its sides. An unsigned size stays.
 */
export function reflectRegion(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const next: Record<string, unknown> = { ...value };
  for (const key of ["position", "rotation"])
    if (key in value) next[key] = reflectRegion(value[key]);
  for (const key of ["axis", "normal", "across", "inward", "target"])
    if (key in value)
      next[key] = reflectMeasure("vector", value[key]) ?? value[key];
  for (const key of ["turn", "arc", "bias"])
    if (key in value) next[key] = negateQuantity(value[key]);
  const { lower, upper } = value;
  if (isRecord(lower) && isRecord(upper)) {
    next.lower = { ...lower, x: negateQuantity(upper.x) };
    next.upper = { ...upper, x: negateQuantity(lower.x) };
  }
  return next;
}
