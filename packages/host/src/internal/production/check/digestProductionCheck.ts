import { AutoMovieGeometryText } from "@automovie/geometry";

import { hashText } from "../../file/hashText";

/**
 * Digest what decides whether a kept result still answers a check: its
 * definition without `enabled`, the receipt format and its inputs. A function
 * counts by its source text. The order of fields and inputs does not matter.
 */
export function digestProductionCheck(
  check: object,
  format: number,
  inputs: readonly (readonly [name: string, sha256: string])[],
): string {
  return hashText(
    JSON.stringify(
      [
        { ...check, enabled: undefined },
        format,
        [...inputs].sort(([left], [right]) =>
          AutoMovieGeometryText.compareCodeUnits(left, right),
        ),
      ],
      writeCanonical,
    ),
  );
}

/** Give functions and infinite bounds a text, and order the fields. */
function writeCanonical(_key: string, value: unknown): unknown {
  if (typeof value === "function") return String(value);
  if (typeof value === "number" && !(Math.abs(value) < Infinity))
    return String(value);
  if (typeof value === "object" && value !== null && !Array.isArray(value))
    return Object.fromEntries(
      Object.entries(value).sort(([left], [right]) =>
        AutoMovieGeometryText.compareCodeUnits(left, right),
      ),
    );
  return value;
}
