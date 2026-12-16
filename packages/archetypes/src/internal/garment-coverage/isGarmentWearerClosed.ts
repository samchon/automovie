import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";

/**
 * Whether the distinct wearer triangles close: every skin edge between two
 * physical points runs as often in one direction as in the other.
 *
 * The wound triangles then bound their volume exactly, so every ray from a
 * point off the skin crosses it with the same signed count, the point's
 * winding number, even where the posed skin passes through itself.
 */
export function isGarmentWearerClosed(
  topology: Pick<IGarmentWearerTopology, "points" | "faces" | "start" | "fans">,
): boolean {
  const { points, faces, start, fans } = topology;
  const others: number[] = [];
  const tallies: number[] = [];
  function step(other: number, direction: number): void {
    const k: number = others.indexOf(other);
    if (k >= 0) tallies[k]! += direction;
    else {
      others.push(other);
      tallies.push(direction);
    }
  }
  for (let point: number = 0; point < points; ++point) {
    others.length = 0;
    tallies.length = 0;
    // Each fan triangle leaves the point toward its next corner and arrives
    // from its previous one.
    for (let row: number = start[point]!; row < start[point + 1]!; ++row) {
      const t: number = 3 * fans[row]!;
      const j: number = faces[t] === point ? 0 : faces[t + 1] === point ? 1 : 2;
      step(faces[t + (j + 1) % 3]!, 1);
      step(faces[t + (j + 2) % 3]!, -1);
    }
    for (const tally of tallies) if (tally !== 0) return false;
  }
  return true;
}
