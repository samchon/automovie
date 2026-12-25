import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { familyFinding } from "./familyFinding";

/** Report each nonfinite authored scalar at its own slot before evaluating relations. */
export function finiteInputs(
  producer: string,
  input: unknown,
): IAutoMovieCompilerRegistry.IRelative<"range">[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<"range">[] = [];
  const path: (string | number)[] = [];
  visit(input);
  return errors;

  function visit(value: unknown): void {
    if (typeof value === "number" && !Number.isFinite(value))
      errors.push(familyFinding(producer, "range", [...path], null,
        "A scalar is outside the finite number range.", "Supply a finite number in the declared unit."));
    if (!value || typeof value !== "object" || ArrayBuffer.isView(value))
      return;
    for (const [key, child] of Object.entries(value)) {
      path.push(Array.isArray(value) ? Number(key) : key);
      visit(child);
      path.pop();
    }
  }
}
