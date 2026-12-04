export function dent(base: number, depth: number): number {
  if (depth > 0) throw new Error(`A subtractive piece has a depth of ${depth} mm`);
  return base + depth;
}
