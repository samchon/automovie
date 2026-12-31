/**
 * Copy a pose over the one before and flag every vertex that differs from it.
 *
 * Coordinates are compared by `Object.is`, so a change of the sign of zero is a move.
 * Each coordinate of the pose is read once.
 *
 * @param places The former pose, which this one replaces.
 * @param moved Receives one flag for each vertex.
 * @returns How many vertices differ.
 */
export function placeMovedVertices(
  positions: ArrayLike<number>,
  places: Float64Array,
  moved: Uint8Array,
): number {
  let count: number = 0;
  for (let v: number = 0; v < moved.length; ++v) {
    const at: number = 3 * v;
    const x: number = positions[at]!;
    const y: number = positions[at + 1]!;
    const z: number = positions[at + 2]!;
    if (
      Object.is(places[at], x) &&
      Object.is(places[at + 1], y) &&
      Object.is(places[at + 2], z)
    ) {
      moved[v] = 0;
      continue;
    }
    places[at] = x;
    places[at + 1] = y;
    places[at + 2] = z;
    moved[v] = 1;
    ++count;
  }
  return count;
}
