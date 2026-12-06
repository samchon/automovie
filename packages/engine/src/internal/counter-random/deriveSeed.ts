import { hashFnv1a64 } from "./hashFnv1a64";
import { seedBytes } from "./seedBytes";

/**
 * Derive a 64-bit seed from the film seed and ordered stable IDs.
 *
 * Hash UTF-8 bytes with FNV-1a. A 0xff byte follows the film seed and each
 * ID, including empty fields. Pass IDs from the outermost owner inward.
 * The result contains sixteen lowercase hexadecimal digits.
 */
export function deriveSeed(filmSeed: string, ...ids: string[]): string {
  return hashFnv1a64(seedBytes(filmSeed, ids));
}
