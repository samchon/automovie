import { fastenAffordance } from "../prepare-human-fasten-geometry/fastenAffordance";

export function blocked(id: string, reason: string): never {
  return fastenAffordance(
    "fastener.opening",
    id,
    reason,
    "align the crossing angle, extend the slider or widen the aperture",
  );
}
