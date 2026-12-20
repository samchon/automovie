/*
 * The projected `[u, v, depth]` component order for one depth axis.
 */
export function depthAxes(axis: "x" | "y" | "z"): readonly number[] {
  return { x: [1, 2, 0], y: [2, 0, 1], z: [0, 1, 2] }[axis];
}
