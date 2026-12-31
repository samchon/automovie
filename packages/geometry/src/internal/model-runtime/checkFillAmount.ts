import type { ModelIssues } from "./ModelIssues";

/** A mass or density can be checked before the room's volume is known. */
export function checkFillAmount(
  field: "mass" | "density",
  amount: number,
  id: string,
  output: readonly (string | number)[] | number,
  issues: ModelIssues,
): boolean {
  if (amount >= 0 && amount < Infinity) return true;
  const path = typeof output === "number" ? ["outputs", output] : output;
  issues.tell("model.output", "range", [...path, "to", field],
    `What lies in ${id} weighs nothing here, because it needs a closed room and a ${field} of at least 0.`,
    amount);
  return false;
}
