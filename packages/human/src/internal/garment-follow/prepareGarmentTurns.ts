type Vector = readonly [number, number, number];

/** One face at a vertex: its rows, how much it counts there and the axes that read a way in its neutral frame. */
interface IFacet {
  readonly rows: Vector;
  readonly weight: number;
  readonly axes: readonly [along: Vector, across: Vector, off: Vector];
}

/**
 * Prepare how the skin round some of its vertices turns and stretches in a pose.
 *
 * A face takes the ways along its two edges to its posed edges, and its neutral
 * normal to its posed normal at the same length, so cloth keeps its distance from
 * a stretched skin. A vertex takes the mean of its faces by their angles there.
 *
 * @param around Faces at each vertex that may be asked for.
 * @returns For a posed skin, nine numbers by rows for each vertex, or `null` for
 *   a vertex without a face that has an area.
 */
export function prepareGarmentTurns(
  positions: ArrayLike<number>, around: ReadonlyMap<number, readonly Vector[]>,
): (vertex: number) => ((skin: ArrayLike<number>, out: Float64Array, at: number) => void) | null {
  return (vertex) => {
    const facets: IFacet[] = [];
    let whole: number = 0;
    for (const rows of around.get(vertex) ?? []) {
      const [u, v] = edgesOf(positions, rows);
      const normal: Vector = cross(u, v);
      const area: number = dot(normal, normal);
      if (!(area > 0)) continue;
      const weight: number = Math.atan2(Math.sqrt(area), dot(u, v));
      const off: Vector = scale(normal, 1 / Math.sqrt(area));
      facets.push({ rows, weight, axes: [scale(cross(v, normal), 1 / area), scale(cross(normal, u), 1 / area), off] });
      whole += weight;
    }
    if (!facets.length) return null;
    return (skin, out, at) => {
      out.fill(0, at, at + 9);
      for (const { rows, weight, axes } of facets) {
        const [u, v] = edgesOf(skin, rows);
        const normal: Vector = cross(u, v);
        const posed: readonly Vector[] = [u, v, scale(normal, 1 / (Math.hypot(...normal) || Infinity))];
        for (let i: number = 0; i < 3; ++i)
          for (let row: number = 0; row < 3; ++row)
            for (let column: number = 0; column < 3; ++column)
              out[at + 3 * row + column]! += weight / whole * posed[i]![row]! * axes[i]![column]!;
      }
    };
  };
}

/** Edges of a face from its first row. */
function edgesOf(positions: ArrayLike<number>, [a, b, c]: Vector): [Vector, Vector] {
  const to = (row: number): Vector => [
    positions[3 * row]! - positions[3 * a]!, positions[3 * row + 1]! - positions[3 * a + 1]!, positions[3 * row + 2]! - positions[3 * a + 2]!,
  ];
  return [to(b), to(c)];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function scale(a: Vector, by: number): Vector {
  return [a[0] * by, a[1] * by, a[2] * by];
}
