/**
 * Whether a chart's boundary crosses itself once projected, so that two parts
 * of the chart would share texels.
 *
 * Edges sharing an end are skipped, as they can touch but not cross.
 *
 * @reference [xatlas](https://github.com/jpcy/xatlas): the test of a chart's boundary for
 *   crossing itself. A sweep along the tangent replaces its uniform grid
 *
 * @param positions Flat rest positions, metres.
 * @param corners Triangle vertex indices, three per triangle.
 * @param physical Dense physical identity per vertex.
 * @param edges Boundary half-edges. `3 t + k` runs from corner `k` to the next.
 * @param plane Chart tangent, then bitangent.
 */
export function crossesHumanSkinBoundary(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
  edges: readonly number[],
  plane: readonly number[],
): boolean {
  const p0: number = plane[0]!;
  const p1: number = plane[1]!;
  const p2: number = plane[2]!;
  const p3: number = plane[3]!;
  const p4: number = plane[4]!;
  const p5: number = plane[5]!;
  const count: number = edges.length;
  const segments: ISegment[] = new Array<ISegment>(count);
  for (let i: number = 0; i < count; ++i) {
    const edge: number = edges[i]!;
    const t: number = (edge / 3) | 0;
    const a: number = corners[edge]!;
    const b: number = corners[3 * t + ((edge + 1) % 3)]!;
    const a3: number = 3 * a;
    const b3: number = 3 * b;
    const ax: number = positions[a3]! * p0 +
      positions[a3 +
      1]! * p1 +
      positions[a3 +
      2]! * p2;
    const ay: number = positions[a3]! * p3 +
      positions[a3 +
      1]! * p4 +
      positions[a3 +
      2]! * p5;
    const bx: number = positions[b3]! * p0 +
      positions[b3 +
      1]! * p1 +
      positions[b3 +
      2]! * p2;
    const by: number = positions[b3]! * p3 +
      positions[b3 +
      1]! * p4 +
      positions[b3 +
      2]! * p5;
    segments[i] = {
      from: physical[a]!,
      to: physical[b]!,
      ax,
      ay,
      bx,
      by,
      low: ax < bx ? ax : bx,
      high: ax > bx ? ax : bx,
      bottom: ay < by ? ay : by,
      top: ay > by ? ay : by,
    };
  }

  segments.sort((a: ISegment, b: ISegment): number => a.low - b.low);
  const active: ISegment[] = [];
  for (let i: number = 0; i < count; ++i) {
    const segment: ISegment = segments[i]!;
    let j: number = 0;
    while (j < active.length) {
      const other: ISegment = active[j]!;
      if (other.high < segment.low) {
        active[j] = active[active.length - 1]!;
        active.pop();
        continue;
      }
      if (
        other.bottom <= segment.top &&
        other.top >= segment.bottom &&
        other.from !== segment.from &&
        other.from !== segment.to &&
        other.to !== segment.from &&
        other.to !== segment.to &&
        crosses(segment, other)
      )
        return true;
      ++j;
    }
    active.push(segment);
  }
  return false;
}

interface ISegment {
  readonly from: number;
  readonly to: number;
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly low: number;
  readonly high: number;
  readonly bottom: number;
  readonly top: number;
}

/** Whether two open segments cross. Parallel segments never do. */
function crosses(a: ISegment, b: ISegment): boolean {
  const ux: number = a.bx - a.ax;
  const uy: number = a.by - a.ay;
  const vx: number = b.bx - b.ax;
  const vy: number = b.by - b.ay;
  const denominator: number = ux * vy - vx * uy;
  if (denominator === 0) return false;
  const s: number = (ux * (a.ay - b.ay) - uy * (a.ax - b.ax)) / denominator;
  if (s <= 0 || s >= 1) return false;
  const t: number = (vx * (a.ay - b.ay) - vy * (a.ax - b.ax)) / denominator;
  return t > 0 && t < 1;
}
