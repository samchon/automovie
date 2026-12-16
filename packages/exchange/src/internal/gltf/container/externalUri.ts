/** Return the external resource address, excluding inline data and absent URIs. */
export function externalUri(value: unknown, path: string): string | null {
  if (value === undefined) return null;
  if (typeof value !== "string" || value.length === 0)
    throw new Error(`${path} must be a non-empty URI string.`);
  return value.startsWith("data:") ? null : value;
}
