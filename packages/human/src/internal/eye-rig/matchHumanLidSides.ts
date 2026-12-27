import type { IHumanLidRig } from "./IHumanLidRig";

/**
 * Whether the lids of one eye are the reflection of the other eye's, so that one of them tells the
 * shapes of both.
 *
 * Compared are the vertices, their clearance from the globe, their shares of the two lids, and the
 * size and the cornea of the globe. A difference counts when it could move a vertex by more than
 * `least`: a share moves it by no more than that part of the globe's width.
 *
 * @param one The lids of one eye.
 * @param other The lids of the other eye.
 * @param shares What of each vertex of `one` and of `other` the upper and the lower lid carry, two by two.
 * @param partners The vertex across the median plane from each one (`pairHumanSides`).
 * @param least Length below which a shift is dropped, metres.
 */
export function matchHumanLidSides(
  one: IHumanLidRig.ISide,
  other: IHumanLidRig.ISide,
  shares: readonly [one: Float64Array, other: Float64Array],
  partners: Int32Array,
  least: number,
): boolean {
  const near = (a: number, b: number, limit: number = least): boolean => a === b ||
    Math.abs(a - b) <= limit;
  if (one.vertices.length !== other.vertices.length || one.surface?.vertices.size !== other.surface?.vertices.size ||
    !near(one.centre[0], other.centre[0]) || !near(one.centre[1], other.centre[1]) ||
    !near(one.centre[2], -other.centre[2]) || !near(one.equator, other.equator) ||
    !near(one.radius(1, 0, 0), other.radius(1, 0, 0)) ||
    !near(one.contact, other.contact, (180 / Math.PI) * (least / one.equator))) return false;
  const share: number = least / (2 * one.equator);
  const rows: Map<number, number> = new Map(
    other.vertices.map((v: number, row: number): [number, number] => [v, row]),
  );
  for (let row: number = 0; row < one.vertices.length; ++row) {
    const across: number | undefined = rows.get(partners[one.vertices[row]!]!);
    if (across === undefined || !near(one.gaps[row]!, other.gaps[across]!) ||
      !near(shares[0][2 * row]!, shares[1][2 * across]!, share) ||
      !near(shares[0][2 * row + 1]!, shares[1][2 * across + 1]!, share)) return false;
  }
  for (const v of one.surface?.vertices ?? [])
    if (!other.surface!.vertices.has(partners[v]!)) return false;
  return true;
}
