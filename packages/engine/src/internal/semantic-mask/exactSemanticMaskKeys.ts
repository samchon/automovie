import { invalidSemanticMask } from "./invalidSemanticMask";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * Compare one semantic record's complete key set without normalizing it.
 */
export function exactSemanticMaskKeys(
  value: object,
  expected: readonly string[],
  name: string,
): void {
  const actual: string[] = Object.keys(value).sort(
    compareCodeUnits,
  );
  const canonical: string[] = [...expected].sort(
    compareCodeUnits,
  );
  if (
    actual.length !== canonical.length ||
    actual.some(
      (key: string, index: number): boolean => key !== canonical[index],
    )
  )
    invalidSemanticMask(
      `semantic mask ${name} keys are invalid; expected ${canonical.join(", ")}`,
    );
}
