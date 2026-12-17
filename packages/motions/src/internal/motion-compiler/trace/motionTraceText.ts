/** Stable diagnostic text for data records, including signed zero and non-finite findings. */
export function motionTraceText(
  value: unknown,
  references?: ReadonlyMap<object, number>,
): string {
  if (value === null || typeof value !== "object") {
    if (typeof value === "number")
      return Object.is(value, -0) ? "-0" : String(value);
    if (typeof value === "function") return "<reader>";
    return JSON.stringify(value) ?? "undefined";
  }
  const id: number | undefined = references?.get(value);
  if (id !== undefined) return `block#${id}`;
  if (Array.isArray(value))
    return "[" +
      value.map((item: unknown): string => motionTraceText(item, references)).join(",") +
      "]";
  const keys: string[] = Object.keys(value).sort(
    (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0,
  );
  return "{" + keys.map((key: string): string => {
    const field: PropertyDescriptor = Object.getOwnPropertyDescriptor(value, key)!;
    return JSON.stringify(key) + ":" + ("value" in field ? motionTraceText(field.value, references) : "<accessor>");
  }).join(",") + "}";
}
