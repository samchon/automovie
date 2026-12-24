/**
 * Whether a chart's boundary crosses itself once projected, so that two parts
 * of the chart would share texels.
 *
 * Edges sharing an end are skipped, as they can touch but not cross.
 *
 * @reference xatlas at f700c7790aaa030e794b52ba7791a05c085faf0c (MIT), source/xatlas/xatlas.cpp:
 *   the boundary test of `isChartParameterizationValid` with `linesIntersect`. A sweep
 *   along the tangent replaces its uniform grid; https://github.com/jpcy/xatlas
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
  const segments: ISegment[] = edges.map((edge: number): ISegment => {
    const t: number = (edge / 3) | 0;
    const a: number = corners[edge]!;
    const b: number = corners[3 * t + ((edge + 1) % 3)]!;
    const [ax, ay]: [number, number] = project(a);
    const [bx, by]: [number, number] = project(b);
    return {
      from: physical[a]!,
      to: physical[b]!,
      ax,
      ay,
      bx,
      by,
      low: Math.min(ax, bx),
      high: Math.max(ax, bx),
      bottom: Math.min(ay, by),
      top: Math.max(ay, by),
    };
  });

  function project(v: number): [number, number] {
    const [x, y, z]: [number, number, number] =
      [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
    return [
      x * plane[0]! + y * plane[1]! + z * plane[2]!,
      x * plane[3]! + y * plane[4]! + z * plane[5]!,
    ];
  }

  segments.sort((a: ISegment, b: ISegment): number => a.low - b.low);
  let active: ISegment[] = [];
  for (const segment of segments) {
    active =
      active.filter((other: ISegment): boolean => other.high >= segment.low);
    for (const other of active) {
      if (other.bottom > segment.top || other.top < segment.bottom) continue;
      if (other.from === segment.from || other.from === segment.to ||
          other.to === segment.from || other.to === segment.to)
        continue;
      if (crosses(segment, other)) return true;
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
