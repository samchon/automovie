import { createHash } from "node:crypto";

/** Node's SHA-256 of a UTF-8 string in the receipt's `sha256:` form. */
export function sha256(text: string): string {
  return `sha256:${createHash("sha256").update(text, "utf8").digest("hex")}`;
}
