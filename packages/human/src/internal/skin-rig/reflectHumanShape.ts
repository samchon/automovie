import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * A shape of the skin as the other side of the body has it.
 *
 * @param shape Its rows by vertex: forward, up and right.
 * @param partners The vertex across the median plane from each one (`pairHumanSides`).
 * @returns The reflected rows by rising vertex, or nothing where a moved vertex has no partner.
 */
export function reflectHumanShape(
  shape: Pick<IAutoMovieMeshMorphTarget, "indices" | "positions" | "normals">,
  partners: Int32Array,
): { indices: number[]; positions: number[]; normals: number[] | null } | undefined {
  const across: number[] = Array.from(
    shape.indices!,
    (v: number): number => partners[v]!,
  );
  if (across.includes(-1)) return undefined;
  const order: number[] = [...across.keys()].sort(
    (a: number, b: number): number => across[a]! - across[b]!,
  );
  const turn = (rows: ArrayLike<number>): number[] =>
    order.flatMap((row: number): number[] => [
      rows[3 * row]!,
      rows[3 * row + 1]!,
      -rows[3 * row + 2]!,
    ]);
  return {
    indices: order.map((row: number): number => across[row]!),
    positions: turn(shape.positions),
    normals: shape.normals ? turn(shape.normals) : null,
  };
}
