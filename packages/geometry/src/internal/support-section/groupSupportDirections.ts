import { directionTurn } from "./directionTurn";

/**
 * Group the planes of one direction and order the groups counter-clockwise from
 * the positive first axis: by half turn, then by the exact sign of the turn.
 *
 * @returns Per direction its plane ordinals in ascending order.
 */
export function groupSupportDirections(
  normals: readonly (readonly [number, number])[],
): number[][] {
  function half([x, z]: readonly [number, number]): number {
    return z > 0 || (z === 0 && x > 0) ? 0 : 1;
  }
  function order(i: number, j: number): number {
    const a: readonly [number, number] = normals[i]!;
    const b: readonly [number, number] = normals[j]!;
    return half(a) - half(b) || -directionTurn(a, b);
  }
  const groups: number[][] = [];
  for (const plane of normals
    .map((_: readonly [number, number], index: number): number => index)
    .sort((i: number, j: number): number => order(i, j) || i - j)) {
    const last: number[] | undefined = groups.at(-1);
    if (last !== undefined && order(last[0]!, plane) === 0) last.push(plane);
    else groups.push([plane]);
  }
  return groups;
}
