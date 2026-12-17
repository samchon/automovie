import { HUMAN_FOOT_PLACES_TOES } from "../../foot/foot-places/HUMAN_FOOT_PLACES_TOES";

/**
 * Enumerate the actual toe production names without preparing any geometry.
 */
export function humanFootToeSourcesNames(
  side: "left" | "right",
): readonly string[] {
  return Array.from(
    HUMAN_FOOT_PLACES_TOES.keys(),
    (index: number): string => `toe.${side}.${index + 1}`,
  );
}
