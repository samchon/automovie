/** Check a lowercase hexadecimal SHA-256 digest. */
export function isSha256Digest(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}
