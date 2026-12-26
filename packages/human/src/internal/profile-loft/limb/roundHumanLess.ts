/**
 * The lesser of two lengths, rounded where they come nearer to each other than `wide`.
 *
 * A skin that meets a plane so turns into it without an edge.
 */
export function roundHumanLess(a: number, b: number, wide: number): number {
  const near: number = Math.max(0, wide - Math.abs(a - b)) / wide;
  return Math.min(a, b) - near * near * wide / 4;
}
