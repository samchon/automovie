import assert from "node:assert/strict";

/**
 * No face of a skin lies turned over against the skin round it: each looks the way that the
 * faces at its three corners look together, each by its area. A failure counts the turned
 * faces of every part and names the middle of one, in millimetres left, up and forward.
 */
export function assertHumanSkinUnturned({ positions, indices, coordinates, owners }: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  /** The part of each vertex first, three numbers for a vertex. */
  readonly coordinates: ArrayLike<number>;
  readonly owners: readonly string[];
}): void {
  const across = (face: number): [number, number, number] => {
    const [a, b, c]: [number, number, number] = [3 * indices[face]!, 3 * indices[face + 1]!, 3 * indices[face + 2]!];
    const from = (corner: number, axis: number): number => positions[corner + axis]! - positions[a + axis]!;
    const turn = (i: number, j: number): number => from(b, i) * from(c, j) - from(b, j) * from(c, i);
    return [turn(1, 2), turn(2, 0), turn(0, 1)];
  };
  const normals: Float64Array = new Float64Array(positions.length);
  for (let face = 0; face < indices.length; face += 3) {
    const normal: readonly number[] = across(face);
    for (let corner = 0; corner < 3; ++corner)
      for (let axis = 0; axis < 3; ++axis) normals[3 * indices[face + corner]! + axis]! += normal[axis]!;
  }
  const turned: Map<string, number> = new Map();
  let first: number | undefined;
  for (let face = 0; face < indices.length; face += 3) {
    const normal: readonly number[] = across(face);
    let facing: number = 0;
    for (let corner = 0; corner < 3; ++corner)
      for (let axis = 0; axis < 3; ++axis) facing += normal[axis]! * normals[3 * indices[face + corner]! + axis]!;
    if (facing > 0) continue;
    first ??= face;
    const part: string = owners[coordinates[3 * indices[face]!]!]!;
    turned.set(part, (turned.get(part) ?? 0) + 1);
  }
  if (first === undefined) return;
  const middle = (axis: number): number =>
    [0, 1, 2].reduce((sum, corner) => sum + positions[3 * indices[first! + corner]! + axis]!, 0) * 1000 / 3;
  // The mesh is stated in metres forward, up and right.
  const at: string = [-middle(2), middle(1), middle(0)].map((value) => value.toFixed(1)).join(", ");
  assert.fail(`Faces lie turned over: ${[...turned].map(([part, count]) => `${count} at ${part}`).join(", ")}. One is at ${at} mm.`);
}
