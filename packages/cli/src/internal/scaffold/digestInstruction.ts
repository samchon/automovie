import { createHash } from "node:crypto";

/**
 * Identify an instruction's text, whatever line endings Git gave its checkout.
 *
 * @returns The SHA-256 digest in lowercase hexadecimal.
 */
export function digestInstruction(text: string): string {
  return createHash("sha256")
    .update(text.replace(/\r\n?/gu, "\n"), "utf8")
    .digest("hex");
}
