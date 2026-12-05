import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";

/**
 * Deep-copy response data with object keys in code-unit order.
 */
export function canonicalAdviceValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalAdviceValue);
  if (typeof value !== "object" || value === null) return value;
  const record: Record<string, unknown> = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(record)
      .sort(AutoMovieEngineText.compareCodeUnits)
      .map((key: string): [string, unknown] => [
        key,
        canonicalAdviceValue(record[key]),
      ]),
  );
}
