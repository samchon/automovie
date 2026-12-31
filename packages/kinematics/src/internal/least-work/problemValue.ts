/** Encode an ordered declaration field without rounding, including unbounded limits. */
export function problemValue(value: unknown): string {
  if (typeof value === "number") return Object.is(value, -0) ? "-0" : String(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (value === null || typeof value !== "object") return String(value);
  if (Array.isArray(value)) return `[${value.map(problemValue).join(",")}]`;
  const fields: string[] = Object.entries(value).map(
    ([key, field]) => `${JSON.stringify(key)}:${problemValue(field)}`,
  );
  return `{${fields.join(",")}}`;
}
