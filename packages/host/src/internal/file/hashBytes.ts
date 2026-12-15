import { createHash } from "node:crypto";

/** Hash the given byte view as a lowercase SHA-256 digest. */
export function hashBytes(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
