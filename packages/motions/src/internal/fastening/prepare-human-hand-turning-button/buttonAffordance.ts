import { fastenAffordance } from "../prepare-human-fasten-geometry/fastenAffordance";

export function buttonAffordance(value: unknown, reason: string): never {
  return fastenAffordance(
    "fastener.button",
    value,
    reason,
    "stage opposite faces on a hinged box carried by the slider",
  );
}
