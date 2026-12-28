import type { PartMeasure } from "./PartMeasure";

/**
 * How far a rod goes up and to the side when it leans from upright.
 *
 * @param length The length of the rod, metres.
 * @param degrees How far it leans.
 */
export function leaning(
  length: PartMeasure,
  degrees: PartMeasure,
): Readonly<{ up: PartMeasure; aside: PartMeasure }> {
  const share = (of: "sin" | "cos"): PartMeasure => ({
    operator: "*",
    left: length,
    right: { function: of, of: degrees },
  });
  return { up: share("cos"), aside: share("sin") };
}
