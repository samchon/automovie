import { deriveSeed } from "./deriveSeed";

/** Keep the first thirteen hexadecimal digits of a child seed as an exact 52-bit draw seed. */
export function deriveNumericSeed(seed: number, ...ids: string[]): number {
  return Number.parseInt(deriveSeed(String(seed), ...ids).slice(0, 13), 16);
}
