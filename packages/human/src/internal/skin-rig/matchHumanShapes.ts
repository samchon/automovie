import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * Whether two shapes of the skin are each other's reflections.
 *
 * A shift under `least` is dropped when a shape is stored, so a row may stand on one side alone and
 * lack that much on the other. What differs besides may be as much again.
 *
 * @param one The shape of one side: forward, up and right.
 * @param other The shape of the other side.
 * @param partners The vertex across the median plane from each one (`pairHumanSides`).
 * @param least Length below which a shift is dropped, metres.
 */
export function matchHumanShapes(
  one: Pick<IAutoMovieMeshMorphTarget, "indices" | "positions">,
  other: Pick<IAutoMovieMeshMorphTarget, "indices" | "positions">,
  partners: Int32Array,
  least: number,
): boolean {
  const rows: Map<number, number> = new Map();
  other.indices!.forEach((v: number, row: number): void => {
    rows.set(v, row);
  });
  const limit: number = 2 * least;
  const far = (
    from: ArrayLike<number>,
    row: number,
    to: ArrayLike<number>,
    across: number | undefined,
  ): boolean =>
    [1, 1, -1].some((sign: number, axis: number): boolean =>
      Math.abs(from[3 * row + axis]! - (across === undefined ? 0 : sign * to[3 * across + axis]!)) > limit);
  for (let row: number = 0; row < one.indices!.length; ++row) {
    const across: number = partners[one.indices![row]!]!;
    if (
      across < 0 ||
      far(one.positions, row, other.positions, rows.get(across))
    )
      return false;
    rows.delete(across);
  }
  for (const row of rows.values())
    if (far(other.positions, row, other.positions, undefined)) return false;
  return true;
}
