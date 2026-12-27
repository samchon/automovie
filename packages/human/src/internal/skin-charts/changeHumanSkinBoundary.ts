/**
 * Change one chart boundary, keeping the position of each edge.
 *
 * A nonnegative edge is added, its bitwise complement removes it. Omit
 * the edge to undo all edits in reverse order, including every swap.
 */
export function changeHumanSkinBoundary(
  boundary: number[], positions: Int32Array, changes: number[], edge?: number,
): void {
  if (edge === undefined) {
    while (changes.length) {
      const last = changes.pop()!;
      if (last >= 0) {
        boundary.pop();
        positions[last] = -1;
      } else {
        const index = changes.pop()!;
        if (index < boundary.length) {
          const moved = boundary[index]!;
          positions[moved] = boundary.length;
          boundary.push(moved);
        }
        boundary[index] = ~last;
        positions[~last] = index;
      }
    }
  } else if (edge >= 0) {
    positions[edge] = boundary.length;
    boundary.push(edge);
    changes.push(edge);
  } else {
    const index = positions[~edge]!;
    if (index < 0) return;
    const moved = boundary.pop()!;
    if (index < boundary.length) {
      boundary[index] = moved;
      positions[moved] = index;
    }
    positions[~edge] = -1;
    changes.push(index, edge);
  }
}
