import assert from "node:assert/strict";

/**
 * Every edge of a closed skin runs as often one way as the other. A failure counts the open
 * edges and names the middle of one, in millimetres left, up and forward.
 */
export function assertHumanSkinClosed({ positions, indices }: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
}): void {
  const count: number = positions.length / 3;
  const edges: Map<number, number> = new Map();
  for (let i = 0; i < indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const [a, b]: [number, number] = [indices[i + k]!, indices[i + (k + 1) % 3]!];
      const key: number = Math.min(a, b) * count + Math.max(a, b);
      edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1));
    }
  const open: number[] = [...edges].flatMap(([key, turns]) => turns === 0 ? [] : [key]);
  if (open.length === 0) return;
  const [a, b]: [number, number] = [Math.floor(open[0]! / count), open[0]! % count];
  // The mesh is stated in metres forward, up and right.
  const at: number[] = [[2, -500], [1, 500], [0, 500]]
    .map(([axis, scale]) => scale! * (positions[3 * a + axis!]! + positions[3 * b + axis!]!));
  assert.fail(`${open.length} edges are open, one at ${at.map((value) => value.toFixed(1)).join(", ")} mm`);
}
