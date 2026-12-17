/**
 * A union of consistently oriented triangles can change its covering
 * number only across a boundary. Cancel opposite edges of fully admitted
 * triangles. If every remaining edge strictly misses the patch, one
 * interior witness proves coverage throughout. No gap-area tolerance is
 * involved. Ambiguous orientations fall through to polygon subtraction.
 */
export function certifyGarmentInterior(
  patch: number[][],
  panels: number[][][],
  minimum: number,
  maximum: number,
): boolean {
  // Clipping an inset can move every corner away from the chart origin.
  const sample = [0, 1].map(
    (i) => (patch[0]![i]! + patch[1]![i]! + patch[2]![i]!) / 3,
  );
  if (patch.some((p, i) => side(p, patch[(i + 1) % 3]!, sample) !== 1))
    return false;
  let covered = false;
  const boundary = new Map<string, { a: number[]; b: number[]; count: number }>();
  for (const panel of panels) {
    if (!panel.every((p) => p[2]! >= minimum && p[2]! <= maximum) ||
        side(panel[0]!, panel[1]!, panel[2]!) !== 1) continue;
    let inside = true;
    for (let i: number = 0; i < 3; ++i) {
      const a = panel[i]!;
      const b = panel[(i + 1) % 3]!;
      if (side(a, b, sample) !== 1) inside = false;
      const opposite = boundary.get(b.join(",") + "/" + a.join(","));
      if (opposite?.count) --opposite.count;
      else {
        const key = a.join(",") + "/" + b.join(",");
        const edge = boundary.get(key);
        if (edge) ++edge.count;
        else boundary.set(key, { a, b, count: 1 });
      }
    }
    covered ||= inside;
  }
  if (!covered) return false;
  for (const { a, b, count } of boundary.values()) {
    if (!count) continue;
    // Separating axes of the segment and the three patch edges.
    const direction = side(a, b, patch[0]!);
    if (direction && patch.every((p) => side(a, b, p) === direction)) continue;
    if (!patch.some((p, i) => {
      const q = patch[(i + 1) % 3]!;
      return side(p, q, a) < 0 && side(p, q, b) < 0;
    })) return false;
  }
  return true;
}

/** Four subtractions, two products and a final difference in binary64. */
function side(a: number[], b: number[], c: number[]): number {
  const left = (b[0]! - a[0]!) * (c[1]! - a[1]!);
  const right = (b[1]! - a[1]!) * (c[0]! - a[0]!);
  const bound = 8 * Number.EPSILON * (Math.abs(left) +
    Math.abs(right)) +
    8 * Number.MIN_VALUE;
  return Math.abs(left - right) > bound ? Math.sign(left - right) : 0;
}
