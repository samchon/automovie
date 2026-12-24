/** Parse the bytes of a receipt as one JSON object. */
export function parseReceiptJson(
  bytes: Uint8Array,
  fail: (field: string, message: string) => never,
): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (cause) {
    return fail(
      "json",
      `is not UTF-8 JSON: ${cause instanceof Error ? cause.message : String(cause)}`,
    );
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return fail("json", "is not a JSON object.");
  return value as Record<string, unknown>;
}
