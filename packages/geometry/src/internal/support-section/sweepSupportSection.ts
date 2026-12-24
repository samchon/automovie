import { determinantMatrix3 } from "../matrix/matrixDifferentials/determinantMatrix3";
import type { ISupportSectionCorner } from "./ISupportSectionCorner";
import { directionTurn } from "./directionTurn";
import { tightestSupportPlanes } from "./tightestSupportPlanes";

/**
 * Intersect half-planes by an angular sweep over a double-ended queue.
 *
 * Every plane is compared with the corners at the two ends of the queue only, by
 * the exact sign of a determinant of three lines, so the cost beside the sorted
 * directions is linear and two planes at a very small angle still meet in the
 * right order.
 *
 * @param groups Planes by direction, counter-clockwise.
 * @returns The corners counter-clockwise, or null for an empty, flat or
 * unbounded section.
 */
export function sweepSupportSection(
  groups: readonly (readonly number[])[],
  normals: readonly (readonly [number, number])[],
  offsets: readonly number[],
): ISupportSectionCorner[] | null {
  const planes: number[][] = groups.map((group: readonly number[]): number[] =>
    tightestSupportPlanes(group, normals, offsets),
  );
  const count: number = planes.length;
  function turn(a: number, b: number): number {
    return directionTurn(normals[planes[a]![0]!]!, normals[planes[b]![0]!]!);
  }
  /** Positive when the corner of a and b lies strictly inside c. */
  function room(a: number, b: number, c: number): number {
    return determinantMatrix3(
      [a, b, c].flatMap((group: number): number[] => {
        const plane: number = planes[group]![0]!;
        return [...normals[plane]!, offsets[plane]!];
      }),
    );
  }
  // Directions that leave a half turn free bound nothing.
  if (count < 3) return null;
  for (let at: number = 0; at < count; at++)
    if (turn(at, (at + 1) % count) <= 0) return null;
  const queue: number[] = [];
  let front: number = 0;
  for (let at: number = 0; at < count; at++) {
    while (
      queue.length - front >= 2 &&
      room(queue.at(-2)!, queue.at(-1)!, at) <= 0
    )
      queue.pop();
    while (
      queue.length - front >= 2 &&
      room(queue[front]!, queue[front + 1]!, at) <= 0
    )
      front++;
    // The planes between were redundant; a half turn without them is empty.
    if (queue.length > front && turn(queue.at(-1)!, at) <= 0) return null;
    queue.push(at);
  }
  for (let trimmed: boolean = true; trimmed; ) {
    trimmed = false;
    if (
      queue.length - front >= 3 &&
      room(queue.at(-2)!, queue.at(-1)!, queue[front]!) <= 0
    ) {
      queue.pop();
      trimmed = true;
    }
    if (
      queue.length - front >= 3 &&
      room(queue[front]!, queue[front + 1]!, queue.at(-1)!) <= 0
    ) {
      front++;
      trimmed = true;
    }
  }
  const faces: number[] = queue.slice(front);
  if (faces.length < 3) return null;
  const corners: ISupportSectionCorner[] = [];
  for (const [at, face] of faces.entries()) {
    const next: number = faces[(at + 1) % faces.length]!;
    if (turn(face, next) <= 0) return null;
    const tight: number[] = [...planes[face]!, ...planes[next]!];
    // A plane without a face touches only the corner whose faces lie on both
    // sides of its direction.
    for (
      let between: number = (face + 1) % count;
      between !== next;
      between = (between + 1) % count
    ) {
      const slack: number = room(face, next, between);
      if (slack < 0) return null;
      if (slack === 0) tight.push(...planes[between]!);
    }
    tight.sort((a: number, b: number): number => a - b);
    const second: number = tight.find(
      (plane: number): boolean =>
        directionTurn(normals[tight[0]!]!, normals[plane]!) !== 0,
    )!;
    corners.push({ tight, pair: [tight[0]!, second] });
  }
  return corners;
}
