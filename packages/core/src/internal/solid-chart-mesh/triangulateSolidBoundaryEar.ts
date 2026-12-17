import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { orientSolidChart } from "./orientSolidChart";
import { triangulateSolidBoundaryIdentity } from "./triangulateSolidBoundaryIdentity";
import { triangulateSolidBoundaryRepresented } from "./triangulateSolidBoundaryRepresented";
import { triangulateSolidBoundarySeparable } from "./triangulateSolidBoundarySeparable";

/*
 * A positive ear retains every other original boundary occurrence on or inside
 * its triangle.
 */
export function triangulateSolidBoundaryEar(
  corners: readonly ITriangulateSolidBoundaryCorner[],
  working: readonly number[],
  at: number,
  period: number | undefined,
  links: ReadonlyMap<string, number>,
  indexed: boolean,
  phaseLimit: number,
  occupied: ReadonlySet<string> | undefined,
): boolean {
  const a: ITriangulateSolidBoundaryCorner =
    corners[working[(at + working.length - 1) % working.length]!]!;
  const b: ITriangulateSolidBoundaryCorner = corners[working[at]!]!;
  const c: ITriangulateSolidBoundaryCorner = corners[working[(at +
    1) %
    working.length]!]!;
  if (
    a.id === b.id ||
    b.id === c.id ||
    c.id === a.id ||
    orientSolidChart(a.point, b.point, c.point) <= 0
  )
    return false;
  const span: number =
    Math.max(a.point[1], b.point[1], c.point[1]) -
    Math.min(a.point[1], b.point[1], c.point[1]);
  if (
    span > phaseLimit ||
    (period !== undefined &&
      (span > period / 2 || (indexed && span === period / 2)))
  )
    return false;
  const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(a, c);
  if (
    (occupied?.has(key) === true && !links.has(key)) ||
    (links.has(key) && links.get(key) !== turn) ||
    !triangulateSolidBoundaryRepresented(a, b, c, period, indexed, phaseLimit)
  )
    return false;
  // Godot 7c97c2977's Triangulate::snip reads the ear's coordinates once.
  // Keep the bounds closed as in Jolt 7f019b736a52's AABox::Contains (MIT).
  // A point outside this rectangle is outside the ear and the diagonal's box.
  const minX: number = Math.min(a.point[0], b.point[0], c.point[0]);
  const maxX: number = Math.max(a.point[0], b.point[0], c.point[0]);
  const minY: number = Math.min(a.point[1], b.point[1], c.point[1]);
  const maxY: number = Math.max(a.point[1], b.point[1], c.point[1]);
  for (const index of working) {
    const candidate: ITriangulateSolidBoundaryCorner = corners[index]!;
    const x: number = candidate.point[0];
    const y: number = candidate.point[1];
    if (x < minX || maxX < x || y < minY || maxY < y) continue;
    if (
      (candidate.id === a.id && candidate.lift === a.lift) ||
      (candidate.id === b.id && candidate.lift === b.lift) ||
      (candidate.id === c.id && candidate.lift === c.lift)
    )
      continue;
    const outside: boolean =
      orientSolidChart(a.point, b.point, candidate.point) < 0 ||
      orientSolidChart(b.point, c.point, candidate.point) < 0 ||
      orientSolidChart(c.point, a.point, candidate.point) < 0;
    if (
      !outside ||
      !triangulateSolidBoundarySeparable(a, c, candidate, period, indexed, phaseLimit)
    )
      return false;
  }
  return true;
}
