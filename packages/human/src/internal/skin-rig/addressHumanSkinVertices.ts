/**
 * Give vertices that changed their part an address of their own in the new part.
 *
 * An address must name one vertex, or an attachment lands on another one. So a
 * changed vertex continues the chart beside it: station and phase run on linearly
 * from a whole triangle of one part to the vertex's place on that triangle's
 * plane.
 *
 * The triangle is looked for along the surface, because the skin of the other lip
 * can be closer through the air. Of the first ones met, the vertex takes the one
 * with the least sum of absolute barycentric weights, which carries the least of
 * its chart's error on. Without such a triangle the vertex takes the row of the
 * first unchanged vertex of its surface that is met, or keeps its own.
 *
 * @param mesh Positions and closed triangles. Stations are normalized shares
 *   unless the surface still carries its original sketch row numbers.
 * @param labels Surface of each vertex. A vertex takes an address of its own surface.
 * @param changed Vertices whose rows are replaced.
 * @param coordinates The `[owner, station, phase]` rows, changed in place.
 * @returns The changed vertices that have no address of their own.
 */
export function addressHumanSkinVertices(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly stations?: "rows" | "shares";
  },
  labels: ArrayLike<number>,
  changed: ReadonlySet<number>,
  coordinates: Float64Array,
): number[] {
  const alone: number[] = [];
  if (!changed.size) return alone;
  const { positions, indices } = mesh;
  // Link corners from the end so that each search still sees incident faces
  // in drawing order. Store one plus the corner index, leaving zero for the end.
  const first: Uint32Array = new Uint32Array(labels.length);
  const following: Uint32Array = new Uint32Array(indices.length);
  for (let i = indices.length - 1; i >= 0; --i) {
    const v: number = indices[i]!;
    following[i] = first[v]!;
    first[v] = i + 1;
  }
  // A vertex that will be dropped or assigned to another part cannot
  // define either end of the remaining chart.
  const spans = mesh.stations === "rows"
    ? new Map<number, [number, number]>()
    : undefined;
  if (spans) {
    for (let v = 0; v < labels.length; ++v) {
      if (!first[v] || changed.has(v)) continue;
      const owner: number = coordinates[3 * v]!;
      const row: number = coordinates[3 * v + 1]!;
      const span = spans.get(owner);
      if (!span) spans.set(owner, [row, row]);
      else {
        if (row < span[0]) span[0] = row;
        if (row > span[1]) span[1] = row;
      }
    }
  }

  for (const v of changed) {
    const seen: Set<number> = new Set([v]);
    const faces: Set<number> = new Set();
    let ring: number[] = [v];
    let least: number = Infinity;
    let beside: number | undefined;
    while (least === Infinity) {
      const next: number[] = [];
      for (const from of ring)
        for (let k = first[from]!; k; k = following[k - 1]!) {
          const index: number = k - 1;
          const t: number = index - index % 3;
          // The first visit already enqueues every eligible corner.
          if (faces.has(t)) continue;
          faces.add(t);
          const corners: ICorners = [
            indices[t]!,
            indices[t + 1]!,
            indices[t + 2]!,
          ];
          for (const corner of corners)
            if (labels[corner] === labels[v] && !seen.has(corner)) {
              seen.add(corner);
              next.push(corner);
              if (!changed.has(corner)) beside ??= corner;
            }
          const [a, b, c] = corners;
          const owner: number = coordinates[3 * a]!;
          if (corners.some((corner) =>
            changed.has(corner) || labels[corner] !== labels[v] || coordinates[3 * corner] !== owner)) continue;
          const weights: [number, number, number] | null = weigh(
            positions,
            v,
            a,
            b,
            c,
          );
          if (!weights) continue;
          const reach: number = Math.abs(weights[0]) +
            Math.abs(weights[1]) +
            Math.abs(weights[2]);
          if (reach >= least) continue;
          least = reach;
          continueChart(coordinates, v, corners, weights, spans?.get(owner));
        }
      if (least === Infinity && !next.length) {
        alone.push(v);
        if (beside !== undefined)
          for (let k = 0; k < 3; ++k)
            coordinates[3 * v +
            k] = coordinates[3 * beside +
            k]!;
        break;
      }
      ring = next;
    }
  }
  return alone;
}

type ICorners = readonly [a: number, b: number, c: number];

/** Barycentric weights of a vertex on a triangle's plane, or null without an area. */
function weigh(
  positions: ArrayLike<number>, v: number, a: number, b: number, c: number,
): [number, number, number] | null {
  let [bb, bc, cc, bp, cp] = [0, 0, 0, 0, 0];
  for (let k = 0; k < 3; ++k) {
    const from: number = positions[3 * a + k]!;
    const [ab, ac, ap] = [
      positions[3 * b + k]! - from,
      positions[3 * c + k]! - from,
      positions[3 * v + k]! - from,
    ];
    bb += ab * ab;
    bc += ab * ac;
    cc += ac * ac;
    bp += ab * ap;
    cp += ac * ap;
  }
  const area: number = bb * cc - bc * bc;
  if (area <= 0) return null;
  const [second, third] = [
    (cc * bp - bc * cp) / area,
    (bb * cp - bc * bp) / area,
  ];
  return [1 - second - third, second, third];
}

/**
 * Write the row at which a triangle's chart continues to a vertex.
 *
 * A vertex past an end of the chart stays halfway
 * between the triangle's middle and that end, on the same line.
 */
function continueChart(
  coordinates: Float64Array, v: number, corners: ICorners, weights: readonly [number, number, number],
  [low, high]: readonly [number, number] = [0, 1],
): void {
  const start: number = coordinates[3 * corners[0] + 2]!;
  const stations: number[] = corners.map(
    (corner) => coordinates[3 * corner + 1]!,
  );
  // A triangle spans less than half a turn, which tells the two sides of the seam apart.
  const phases: number[] = corners.map((corner) => {
    const turn: number = coordinates[3 * corner + 2]! - start;
    return turn - TURN * Math.round(turn / TURN);
  });
  const mix = (values: readonly number[], shares: readonly number[]): number =>
    values[0]! * shares[0]! + values[1]! * shares[1]! + values[2]! * shares[2]!;
  let station: number = mix(stations, weights);
  let phase: number = mix(phases, weights);
  if (low === high) station = low;
  else if (station < low || station > high) {
    const [middle, centre] = [mix(stations, THIRDS), mix(phases, THIRDS)];
    const end: number = station < low ? low : high;
    const step: number = station - middle;
    if (step !== 0)
      phase = centre + (end -
      middle) / step / 2 * (phase -
      centre);
    station = middle + (end - middle) / 2;
  }
  coordinates[3 * v] = coordinates[3 * corners[0]]!;
  coordinates[3 * v + 1] = station;
  coordinates[3 * v +
    2] =
    start + phase - TURN * Math.floor((start + phase) / TURN);
}

const TURN: number = 2 * Math.PI;
const THIRDS: readonly number[] = [1 / 3, 1 / 3, 1 / 3];
