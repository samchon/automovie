import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";

/**
 * Admit a raw SHA-256 file digest: exactly 64 lowercase hexadecimal digits.
 */
export function isRawSha256(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 64 &&
    AutoMovieEngineSha256DigestPattern.test(`sha256:${value}`)
  );
}
