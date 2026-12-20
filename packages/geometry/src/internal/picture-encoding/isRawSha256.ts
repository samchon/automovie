import { SHA256_DIGEST_PATTERN } from "../model-validation/SHA256_DIGEST_PATTERN";

/**
 * Admit a raw SHA-256 file digest: exactly 64 lowercase hexadecimal digits.
 */
export function isRawSha256(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 64 &&
    SHA256_DIGEST_PATTERN.test(`sha256:${value}`)
  );
}
