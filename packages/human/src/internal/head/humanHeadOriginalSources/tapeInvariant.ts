import { TOP } from "./TOP";
import { INNER } from "./INNER";

export function tapeInvariant(name: string): boolean {
  return (
    TOP.has(name) ||
    INNER.has(name) ||
    name.startsWith("globe.") ||
    name.startsWith("fissure.")
  );
}
