import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftGrid } from "./ILoftGrid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import type { prepareLoftCurves } from "./prepareLoftCurves";

/**
 * Evaluate the curves of a loft on a grid of so many parts for each of its intervals.
 *
 * @param parts Parts after each place of the sequence, and after each point of a sketch.
 */
export function sampleLoftGrid(
  { rows, corners = [] }: ILoftSolidSketch,
  { tips, spill, sequence, gap, phases, lines, owned, outline }: ReturnType<typeof prepareLoftCurves>,
  parts: { readonly stations: readonly number[]; readonly phases: readonly number[] },
): ILoftGrid {
  const n: number = rows.length;
  const m: number = rows[0]!.length;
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

  const wide: number = vs.length;
  const uCount: number = us.length;
  const seqLen: number = sequence.length;
  const outlines = sequence.map((_, e) => outline(e, vs, true));
  const first: number = tips ? 1 : 0;
  const count: number = uCount * wide + 2 * first;
  const positions: Float64Array = new Float64Array(3 * count);
  const normals: Float64Array = new Float64Array(3 * count);
  const charts: Float64Array = new Float64Array(2 * count);
  if (tips) {
    positions.set(tips[0], 0);
    positions.set(tips[1], 3 * (count - 1));
    charts.set([-1, 0], 0);
    charts.set([n, 0], 2 * (count - 1));
  }
  const stationValues: Float64Array = new Float64Array(uCount);
  for (let r: number = 0; r < uCount; ++r) {
    stationValues[r] = sequence[us[r]![0]]!.row + us[r]![1];
  }
  // Evaluate each column directly with its <= 2 owning line groups in O(seqLen + uCount)
  // instead of summing all L line groups across every knot per station.
  const colPos: Float64Array = new Float64Array(3 * seqLen);
  const colSlo: Float64Array = new Float64Array(3 * seqLen);
  const posA: Float64Array = new Float64Array(3 * uCount);
  const puA: Float64Array = new Float64Array(3 * uCount);
  const pvA: Float64Array = new Float64Array(3 * uCount);
  const posB: Float64Array | null = lines.length > 1 ? new Float64Array(3 * uCount) : null;
  const puB: Float64Array | null = lines.length > 1 ? new Float64Array(3 * uCount) : null;
  const pvB: Float64Array | null = lines.length > 1 ? new Float64Array(3 * uCount) : null;
  const phaseTotal: number = phases[m]!;

  for (let c: number = 0; c < wide; ++c) {
    const colBase: number = 3 * c;
    for (let e: number = 0; e < seqLen; ++e) {
      const { places: ep, slopes: es } = outlines[e]!;
      const dst: number = 3 * e;
      colPos[dst] = ep[colBase]!;
      colPos[dst + 1] = ep[colBase + 1]!;
      colPos[dst + 2] = ep[colBase + 2]!;
      colSlo[dst] = es[colBase]!;
      colSlo[dst + 1] = es[colBase + 1]!;
      colSlo[dst + 2] = es[colBase + 2]!;
    }
    const [j, share]: [number, number] = vs[c]!;
    const turnVal: number = (phases[j]! + share * (phases[j + 1]! - phases[j]!)) / phaseTotal;
    const g0: number = owned[j]!;
    const g1: number = owned[(j + 1) % m]!;
    const c0 = lines[g0]!.cubic;
    const solvedPos0 = c0.solve!(colPos, 3);
    c0.evaluate!(colPos, solvedPos0.starts, solvedPos0.ends, 3, us, posA, puA);
    const solvedSlo0 = c0.solve!(colSlo, 3);
    c0.evaluate!(colSlo, solvedSlo0.starts, solvedSlo0.ends, 3, us, pvA);

    if (g0 === g1) {
      for (let r: number = 0; r < uCount; ++r) {
        const id: number = first + r * wide + c;
        const o: number = 3 * r;
        const dst: number = 3 * id;
        positions[dst] = posA[o]!;
        positions[dst + 1] = posA[o + 1]!;
        positions[dst + 2] = posA[o + 2]!;
        charts[2 * id] = stationValues[r]!;
        charts[2 * id + 1] = turnVal;
        const nx: number = pvA[o + 1]! * puA[o + 2]! - pvA[o + 2]! * puA[o + 1]!;
        const ny: number = pvA[o + 2]! * puA[o]! - pvA[o]! * puA[o + 2]!;
        const nz: number = pvA[o]! * puA[o + 1]! - pvA[o + 1]! * puA[o]!;
        const size: number = hypotBinary64(nx, ny, nz) || 1;
        normals[dst] = nx / size;
        normals[dst + 1] = ny / size;
        normals[dst + 2] = nz / size;
      }
    } else {
      const c1 = lines[g1]!.cubic;
      const solvedPos1 = c1.solve!(colPos, 3);
      c1.evaluate!(colPos, solvedPos1.starts, solvedPos1.ends, 3, us, posB!, puB!);
      const solvedSlo1 = c1.solve!(colSlo, 3);
      c1.evaluate!(colSlo, solvedSlo1.starts, solvedSlo1.ends, 3, us, pvB!);
      const passed: number = share * share * (3 - 2 * share);
      const rate: number = (6 * share * (1 - share)) / (phases[j + 1]! - phases[j]!);
      for (let r: number = 0; r < uCount; ++r) {
        const id: number = first + r * wide + c;
        const o: number = 3 * r;
        const dst: number = 3 * id;
        const l0: number = posB![o]! - posA[o]!;
        const l1: number = posB![o + 1]! - posA[o + 1]!;
        const l2: number = posB![o + 2]! - posA[o + 2]!;
        positions[dst] = posA[o]! + passed * l0;
        positions[dst + 1] = posA[o + 1]! + passed * l1;
        positions[dst + 2] = posA[o + 2]! + passed * l2;
        const ux: number = puA[o]! + passed * (puB![o]! - puA[o]!);
        const uy: number = puA[o + 1]! + passed * (puB![o + 1]! - puA[o + 1]!);
        const uz: number = puA[o + 2]! + passed * (puB![o + 2]! - puA[o + 2]!);
        const vx: number = pvA[o]! + passed * (pvB![o]! - pvA[o]!) + rate * l0;
        const vy: number = pvA[o + 1]! + passed * (pvB![o + 1]! - pvA[o + 1]!) + rate * l1;
        const vz: number = pvA[o + 2]! + passed * (pvB![o + 2]! - pvA[o + 2]!) + rate * l2;
        charts[2 * id] = stationValues[r]!;
        charts[2 * id + 1] = turnVal;
        const nx: number = vy * uz - vz * uy;
        const ny: number = vz * ux - vx * uz;
        const nz: number = vx * uy - vy * ux;
        const size: number = hypotBinary64(nx, ny, nz) || 1;
        normals[dst] = nx / size;
        normals[dst + 1] = ny / size;
        normals[dst + 2] = nz / size;
      }
    }
  }

  // Where all sketches of a ring share a point, the surface has no direction
  // along the ring. Its normal there is the mean of those round it.
  if (!tips) {
    const sharedVertex: Uint8Array = new Uint8Array(m);
    for (let k: number = 0; k < m; ++k) {
      const p0 = rows[0]![k]!;
      let same: boolean = true;
      for (let r: number = 1; r < n; ++r) {
        if (gap(rows[r]![k]!, p0) !== 0) {
          same = false;
          break;
        }
      }
      if (same) sharedVertex[k] = 1;
    }
    const shared: boolean[] = vs.map(([j, share]) =>
      (share === 1 || sharedVertex[j % m] === 1) &&
      (share === 0 || sharedVertex[(j + 1) % m] === 1));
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

  const at = (r: number, c: number): number => {
    if (tips && r < 0) return 0;
    if (tips && r === uCount) return count - 1;
    return first + (r % uCount) * wide + c % wide;
  };
  if (tips) for (
    const [tip, ring] of
    [[0, 0], [count - 1, uCount - 1]] as const
  ) {
    const sum: number[] = [0, 0, 0];
    for (let c = 0; c < wide; ++c)
      for (let a = 0; a < 3; ++a)
        sum[a]! += normals[3 * at(ring, c) + a]!;
    const size: number = hypotBinary64(sum[0]!, sum[1]!, sum[2]!) || 1;
    normals.set(
      sum.map((x) => x / size),
      3 * tip,
    );
  }
  const strips: number[] = tips ? [-1] : [];
  for (let r = 0; r < uCount; ++r)
    if (us[r]![1] !== 1 || tips && r === uCount - 1) strips.push(r);
  const columns: number[] = [];
  for (let c = 0; c < wide; ++c) if (vs[c]![1] !== 1) columns.push(c);
  return { us, vs, positions, normals, charts, strips, columns, at };
}
