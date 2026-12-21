/**
 * A section normal to the local ear or nasal passage axis, in millimetres.
 * Walk the four contacts in positive chart order. Each contact carries
 * the rational shoulder w/(1+w) of the arc leaving it.
 */
type Contact = readonly [u: number, v: number, shoulder: number];
type Ring = readonly [station: number, front: Contact, side: Contact, back: Contact, opposite: Contact];

/** Compile the four independent contacts into the limb(0) loft fields. */
export function buildHumanHeadRings(rings: readonly Ring[]): { knots: number[]; values: number[][] } {
  if (rings.length < 2) throw new RangeError("Expected at least two head sections.");
  const knots: number[] = [];
  const values: number[][] = Array.from({ length: 12 }, () => []);
  for (const [station, front, side, back, opposite] of rings) {
    if (!Number.isFinite(station) || station <= (knots.at(-1) ?? -Infinity))
      throw new RangeError("Head section stations must increase.");
    if (!(front[0] > back[0] && side[1] > opposite[1]))
      throw new RangeError("Head section contacts must be ordered.");
    knots.push(station);
    for (const [i, [u, v, shoulder]] of [front, side, back, opposite].entries()) {
      if (!Number.isFinite(u) || !Number.isFinite(v) || !(shoulder > 0 && shoulder < 1))
        throw new RangeError("Invalid head section point or rational shoulder.");
      values[2 * i]!.push(u);
      values[2 * i + 1]!.push(v);
      values[8 + i]!.push(shoulder);
    }
  }
  return { knots, values };
}
