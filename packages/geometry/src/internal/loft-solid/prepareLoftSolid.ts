import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { arrangeLoftGrid } from "./arrangeLoftGrid";
import { divideLoftIntervals } from "./divideLoftIntervals";
import { prepareLoftCurves } from "./prepareLoftCurves";
import { prepareLoftNodeSlabs } from "./prepareLoftNodeSlabs";
import { prepareLoftTriangleCoeffs } from "./prepareLoftTriangleCoeffs";
import { sumTriangleDipoles } from "./sumTriangleDipoles";

/**
 * Loft closed sketches into a closed solid.
 *
 * A periodic cubic closes every sketch and a cubic runs through the sketches, which
 * leaves off and begins anew at the turns of a line.
 * At an end the curve of one side runs over the tip point into the curve of the
 * opposite side, half the length of the sketch round, so the end is round.
 * Without ends the sketches close into a ring. The sketches of a ring may share
 * points, about which it then turns.
 */
export function prepareLoftSolid(sketch: ILoftSolidSketch): ILoftSolid {
  const { rows, corners = [] } = sketch;
  const n: number = rows.length;
  const m: number = rows[0]!.length;
  const { tips, spill, sequence, point, gap, stations, phases, lines, owned, round, outline } = prepareLoftCurves(
    sketch,
  );
  const parts: ReturnType<typeof divideLoftIntervals> = divideLoftIntervals({
    detail: sketch.detail,
    rows,
    sequence,
    point,
    stations,
    along: (j) => lines[owned[j]!]!.cubic,
    round,
    rowOffset: tips ? spill + 1 : 0,
  });
  const spread = (
    from: number, to: number, counts: readonly number[], breaks: readonly number[] = [],
  ): [number, number][] => {
    const out: [number, number][] = [];
    for (let i = from; i < to; ++i) {
      for (let k = 0; k < counts[i]!; ++k) out.push([i, k / counts[i]!]);
      // Both sides of a corner or a turn have their own normal there.
      if (breaks.includes((i + 1) % to)) out.push([i, 1]);
    }
    return out;
  };
  const bent: readonly number[] = lines.flatMap(({ turns }) => turns);
  const us: [number, number][] = tips
    ? spread(spill, spill + n + 1, parts.stations, bent).slice(1)
    : spread(0, n, parts.stations, bent);
  const vs: [number, number][] = spread(0, m, parts.phases, corners);
  const along: readonly ICubicKnotWeights[] = lines.map(({ cubic }) =>
    cubic.weigh(us),
  );

  const wide: number = vs.length;
  const outlines = sequence.map((_, e) => outline(e, vs, true));
  const first: number = tips ? 1 : 0;
  const count: number = us.length * wide + 2 * first;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const charts: Float64Array = new Float64Array(2 * count);
  if (tips) {
    positions.set(tips[0], 0);
    positions.set(tips[1], 3 * (count - 1));
    charts.set([-1, 0], 0);
    charts.set([n, 0], 2 * (count - 1));
  }
  for (let r = 0; r < us.length; ++r) {
    const station: number = sequence[us[r]![0]]!.row + us[r]![1];
    // Along the ring, then around it, summed over the sketches, on the curves of each point.
    const rings = along.map(({ value, slope }) => {
      const ring: Float64Array = new Float64Array(3 * wide);
      const pu: Float64Array = new Float64Array(3 * wide);
      const pv: Float64Array = new Float64Array(3 * wide);
      outlines.forEach(({ places, slopes }, e) => {
        const w: number = value[r]![e]!;
        const d: number = slope[r]![e]!;
        if (w === 0 && d === 0) return;
        for (let i = 0; i < ring.length; ++i) {
          ring[i]! += w * places[i]!;
          pu[i]! += d * places[i]!;
          pv[i]! += w * slopes[i]!;
        }
      });
      return { ring, pu, pv };
    });
    const { ring, pu, pv } = rings[0]!;
    if (rings.length > 1) for (let c = 0; c < wide; ++c) {
      const [j, share]: [number, number] = vs[c]!;
      const [one, other] = [rings[owned[j]!]!, rings[owned[(j + 1) % m]!]!];
      // Between two points the skin passes from the curves of one to those of the other, level at both.
      const passed: number = share * share * (3 - 2 * share);
      const rate: number = one === other
        ? 0
        : 6 * share * (1 - share) / (phases[j + 1]! - phases[j]!);
      for (let i = 3 * c; i < 3 * c + 3; ++i) {
        const lead: number = other.ring[i]! - one.ring[i]!;
        const [at, u, v] = [
          one.ring[i]! + passed * lead,
          one.pu[i]! + passed * (other.pu[i]! - one.pu[i]!),
          one.pv[i]! + passed * (other.pv[i]! - one.pv[i]!) + rate * lead,
        ];
        ring[i] = at;
        pu[i] = u;
        pv[i] = v;
      }
    }
    positions.set(ring, 3 * (first + r * wide));
    for (let c = 0; c < wide; ++c) {
      const id: number = first + r * wide + c;
      const [j, share]: [number, number] = vs[c]!;
      charts[2 * id] = station;
      charts[2 * id +
        1] =
        (phases[j]! +
        share * (phases[j +
        1]! -
        phases[j]!)) / phases[m]!;
      const o: number = 3 * c;
      const nx: number = pv[o + 1]! * pu[o + 2]! - pv[o + 2]! * pu[o + 1]!;
      const ny: number = pv[o + 2]! * pu[o]! - pv[o]! * pu[o + 2]!;
      const nz: number = pv[o]! * pu[o + 1]! - pv[o + 1]! * pu[o]!;
      const size: number = hypotBinary64(nx, ny, nz) || 1;
      normals[3 * id] = nx / size;
      normals[3 * id + 1] = ny / size;
      normals[3 * id + 2] = nz / size;
    }
  }

  // Where all sketches of a ring share a point, the surface has no direction
  // along the ring. Its normal there is the mean of those round it.
  if (!tips) {
    const shared: boolean[] = vs.map(([j, share]) => {
      const meets = (k: number): boolean =>
        rows.every((row) => gap(row[k % m]!, rows[0]![k % m]!) === 0);
      return (share === 1 || meets(j)) && (share === 0 || meets(j + 1));
    });
    shared.forEach((pole, c) => {
      if (!pole) return;
      const corner: number = (vs[c]![0] + vs[c]![1]) % m;
      const sum: number[] = [0, 0, 0];
      for (const side of [-1, 1]) {
        const beside: number = (c + side + wide) % wide;
        // The other side of a corner has its own normal.
        if (corners.includes(corner) && (side === 1) === (vs[c]![1] === 1))
          continue;
        if (!shared[beside]) for (let r = 0; r < us.length; ++r)
          for (let a = 0; a < 3; ++a)
            sum[a]! += normals[3 * (r * wide + beside) + a]!;
      }
      const size: number = hypotBinary64(sum[0]!, sum[1]!, sum[2]!) || 1;
      for (let r = 0; r < us.length; ++r) {
        normals.set(sum.map((x) => x / size), 3 * (r * wide + c));
        positions.copyWithin(3 * (r * wide + c), 3 * c, 3 * c + 3);
      }
    });
  }

  const triangles: number[] = [];
  /** Points that meet span no triangle. */
  const span = (i0: number, i1: number, i2: number): void => {
    const a: number = 3 * i0;
    const b: number = 3 * i1;
    const c: number = 3 * i2;
    if (
      (positions[a] === positions[b] &&
        positions[a + 1] === positions[b + 1] &&
        positions[a + 2] === positions[b + 2]) ||
      (positions[b] === positions[c] &&
        positions[b + 1] === positions[c + 1] &&
        positions[b + 2] === positions[c + 2]) ||
      (positions[c] === positions[a] &&
        positions[c + 1] === positions[a + 1] &&
        positions[c + 2] === positions[a + 2])
    )
      return;
    triangles.push(i0, i1, i2);
  };
  /** Vertex on a line of the grid. A tip is a line of one point before the first or behind the last. */
  const at = (r: number, c: number): number => {
    if (tips && r < 0) return 0;
    if (tips && r === us.length) return count - 1;
    return first + (r % us.length) * wide + c % wide;
  };
  if (tips) for (
    const [tip, ring] of
    [[0, 0], [count - 1, us.length - 1]] as const
  ) {
    const sum: number[] = [0, 0, 0];
    for (let c = 0; c < wide; ++c)
      for (let a = 0; a < 3; ++a)
      sum[a]! += normals[3 * at(ring, c) +
      a]!;
    const size: number = hypotBinary64(sum[0]!, sum[1]!, sum[2]!) || 1;
    normals.set(
      sum.map((x) => x / size),
      3 * tip,
    );
  }
  // Lines and columns before a gap of the grid. Nothing lies between the two sides of a corner or a turn.
  const strips: number[] = tips ? [-1] : [];
  for (let r = 0; r < us.length; ++r)
    if (
    us[r]![1] !== 1 ||
    tips && r === us.length - 1
  )
    strips.push(r);
  const columns: number[] = [];
  for (let c = 0; c < wide; ++c) if (vs[c]![1] !== 1) columns.push(c);
  const starts: Int32Array = new Int32Array(strips.length * columns.length + 1);
  let quads: number = 0;
  for (const c of columns) for (const r of strips) {
    span(at(r, c), at(r, c + 1), at(r + 1, c + 1));
    span(at(r, c), at(r + 1, c + 1), at(r + 1, c));
    starts[++quads] = triangles.length / 3;
  }
  // Sketches may turn either way about their line. Normals point outwards.
  let volume: number = 0;
  for (let k = 0; k < triangles.length; k += 3) {
    const a: number = 3 * triangles[k]!;
    const b: number = 3 * triangles[k + 1]!;
    const c: number = 3 * triangles[k + 2]!;
    volume += positions[a]! * (positions[b +
      1]! * positions[c +
      2]! -
      positions[b +
      2]! * positions[c +
      1]!)
      - positions[a +
        1]! * (positions[b]! * positions[c +
        2]! -
        positions[b +
        2]! * positions[c]!)
      + positions[a +
        2]! * (positions[b]! * positions[c +
        1]! -
        positions[b +
        1]! * positions[c]!);
  }
  if (volume < 0) {
    for (let i = 0; i < normals.length; ++i) normals[i]! *= -1;
    for (let k = 0; k < triangles.length; k += 3) {
      const tmp: number = triangles[k + 1]!;
      triangles[k + 1] = triangles[k + 2]!;
      triangles[k + 2] = tmp;
    }
  }
  // The curved surface stands off a triangle by half the sum, over its edges, of
  // the products of two corner shares with the turn of the normal along that
  // edge. The products of three shares sum to a third at most.
  let rise: number = 0;
  for (let k = 0; k < triangles.length; k += 3)
    for (let i = 0; i < 3; ++i) {
      const a: number = 3 * triangles[k + i]!;
      const b: number = 3 * triangles[k + (i + 1) % 3]!;
      const turn: number =
        (normals[a]! - normals[b]!) * (positions[a]! - positions[b]!) +
        (normals[a +
          1]! -
          normals[b +
          1]!) * (positions[a +
          1]! -
          positions[b +
          1]!) +
        (normals[a +
          2]! -
          normals[b +
          2]!) * (positions[a +
          2]! -
          positions[b +
          2]!);
      const absTurn: number = (turn < 0 ? -turn : turn) / 6;
      if (absTurn > rise) rise = absTurn;
    }
  const hierarchy: ReturnType<typeof arrangeLoftGrid> = arrangeLoftGrid({
    positions,
    rows: strips.length,
    columns: columns.length,
    source: triangles,
    starts,
    corner: (r, c) => at(strips[r] ?? strips[r - 1]! + 1, columns[c] ?? wide),
  });
  const dipoles: Float64Array = sumTriangleDipoles(
    positions,
    hierarchy.triangles,
    hierarchy.nodes,
  );
  const nodeSlabs: Float64Array | undefined = prepareLoftNodeSlabs(
    positions,
    hierarchy.triangles,
    hierarchy.nodes,
    hierarchy.bounds,
    dipoles,
  );
  return {
    detail: sketch.detail,
    reversed: volume < 0,
    positions,
    normals,
    charts,
    ...(sketch.places && { places: sketch.places }),
    period: tips ? 0 : n,
    rise,
    ...hierarchy,
    dipoles,
    triangleCoeffs: prepareLoftTriangleCoeffs(positions, hierarchy.triangles),
    ...(nodeSlabs !== undefined ? { nodeSlabs } : {}),
  };
}
