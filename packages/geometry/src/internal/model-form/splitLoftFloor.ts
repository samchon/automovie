import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Split both walls at one level. Return the inner rows up to that level
 * for the solid plug. The floor and wall use identical ring coordinates.
 * The caller owns both lists after ordering and curve subdivision.
 */
export function splitLoftFloor(
  outer: IAutoMovieVector3[][],
  inner: IAutoMovieVector3[][],
  thickness: number,
): IAutoMovieVector3[][] {
  const first: number = outer[0]![0]!.y;
  const last: number = outer.at(-1)![0]!.y;
  const sign: number = Math.sign(last - first);
  const level: number = first + sign * thickness;
  if (thickness <= 0 || sign * (level - first) <= 0 || sign * (last - level) <= 0)
    throw new RangeError("A loft floor must have positive thickness and leave an open cavity.");
  let end: number = 0;
  let previous: number = first;
  for (const [index, row] of outer.entries()) {
    const y: number = row[0]!.y;
    if ((index > 0 && sign * (y - previous) <= 0) ||
        row.some((p) => p.y !== y) || inner[index]!.some((p) => p.y !== y))
      throw new RangeError("A floor needs level wall sections in strict height order.");
    if (sign * (level - y) > 0) end = index + 1;
    previous = y;
  }
  const above: number = outer[end]![0]!.y;
  if (above !== level) {
    const below: number = outer[end - 1]![0]!.y;
    const span: number = above - below;
    // Subtraction can overflow across opposite ends of the binary64 range.
    const t: number = Math.abs(span) === Infinity
      ? (level / 2 - below / 2) / (above / 2 - below / 2)
      : (level - below) / span;
    for (const rows of [outer, inner]) {
      const next = rows[end]!;
      const section = rows[end - 1]!.map(({ x, z }, i) => ({
        x: (1 - t) * x + t * next[i]!.x,
        y: level,
        z: (1 - t) * z + t * next[i]!.z,
      }));
      rows.splice(end, 0, section);
    }
  }
  return inner.slice(0, end + 1);
}
