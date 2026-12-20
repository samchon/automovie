import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
/*
 * Pure AST equality ignores omitted optional undefined properties, preserving
 * array order and every actual scalar value.
 */
export function constructionProfileRealizeEqual(
  a: unknown,
  b: unknown,
): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  if (Array.isArray(a) || Array.isArray(b))
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value: unknown, index: number): boolean =>
        constructionProfileRealizeEqual(value, b[index]),
      )
    );
  const left: Record<string, unknown> = a as Record<string, unknown>;
  const right: Record<string, unknown> = b as Record<string, unknown>;
  const keys: string[] = Object.keys(left)
    .filter((key: string): boolean => left[key] !== undefined)
    .sort(AutoMovieGeometryText.compareCodeUnits);
  const other: string[] = Object.keys(right)
    .filter((key: string): boolean => right[key] !== undefined)
    .sort(AutoMovieGeometryText.compareCodeUnits);
  return (
    keys.length === other.length &&
    keys.every(
      (key: string, index: number): boolean =>
        key === other[index] && constructionProfileRealizeEqual(left[key], right[key]),
    )
  );
}
