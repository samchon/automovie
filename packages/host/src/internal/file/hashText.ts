import { hashBytes } from "./hashBytes";

/** Hash the UTF-8 bytes of a text as a lowercase SHA-256 digest. */
export function hashText(text: string): string {
  return hashBytes(Buffer.from(text, "utf8"));
}
