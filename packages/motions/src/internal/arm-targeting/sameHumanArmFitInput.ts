import type { ArmFitInput } from "../arm-pose-planning/ArmFitInput";
import type { IArmFitField } from "../arm-pose-planning/IArmFitField";

/**
 * Compare two sampled inputs in their original field order. A re-laid knot
 * has no input and cannot supply a fit for an unchanged posture.
 */
export function sameHumanArmFitInput(
  first: ArmFitInput,
  second: ArmFitInput | undefined,
): boolean {
  if (first === second) return true;
  if (
    first === null ||
    typeof first !== "object" ||
    second === null ||
    typeof second !== "object" ||
    first.type !== second.type ||
    first.entries.length !== second.entries.length
  )
    return false;
  if (first.type === "list" && second.type === "list")
    return first.entries.every((value: ArmFitInput, i: number): boolean =>
      sameHumanArmFitInput(value, second.entries[i]),
    );
  if (first.type === "record" && second.type === "record")
    return first.entries.every(
      ({ name, value }: IArmFitField, i: number): boolean => {
        const other: IArmFitField = second.entries[i]!;
        return name === other.name && sameHumanArmFitInput(value, other.value);
      },
    );
  return false;
}
