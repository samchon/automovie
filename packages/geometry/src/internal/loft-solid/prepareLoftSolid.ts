import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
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
export function prepareLoftSolid(
  sketch: ILoftSolidSketch,
  lightweight: boolean | ((grid: ILoftSolid) => boolean) = false,
  retainSections: boolean = false,
): ILoftSolid {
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
  let volume: number = 0;
  // Both mesh paths accumulate one term per surviving triangle in grid order.
  const span = (i0: number, i1: number, i2: number): void => {
    const a: number = 3 * i0;
    const b: number = 3 * i1;
    const c: number = 3 * i2;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;
    if (
      (ax === bx && ay === by && az === bz) ||
      (bx === cx && by === cy && bz === cz) ||
      (cx === ax && cy === ay && cz === az)
    ) {
      return;
    }
    if (starts) triangles.push(i0, i1, i2);
    if (buildingIndex) return;
    volume +=
      ax * (by * cz - bz * cy) -
      ay * (bx * cz - bz * cx) +
      az * (bx * cy - by * cx);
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
  let starts: Int32Array | undefined = lightweight
    ? undefined
    : new Int32Array(strips.length * columns.length + 1);
  let buildingIndex: boolean = false;
  const visitCells = (): void => {
    let quads: number = 0;
    for (let ci: number = 0; ci < columns.length; ++ci) {
      const c: number = columns[ci]!;
      for (let ri: number = 0; ri < strips.length; ++ri) {
        const r: number = strips[ri]!;
        const v00: number = at(r, c);
        const v01: number = at(r, c + 1);
        const v11: number = at(r + 1, c + 1);
        const v10: number = at(r + 1, c);
        span(v00, v01, v11);
        span(v00, v11, v10);
        if (starts) starts[++quads] = triangles.length / 3;
      }
    }
  };
  visitCells();
  if (volume < 0) {
    for (let i = 0; i < normals.length; ++i) normals[i]! *= -1;
  }
  if (!starts) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < positions.length; i += 3) {
      const px: number = positions[i]!;
      const py: number = positions[i + 1]!;
      const pz: number = positions[i + 2]!;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
    }
    const grid: ILoftSolid = {
      detail: sketch.detail,
      reversed: volume < 0,
      positions,
      normals,
      charts,
      phases,
      ...(sketch.places && { places: sketch.places }),
      period: tips ? 0 : n,
      rise: 0,
      triangles: new Int32Array(0),
      nodes: new Int32Array(0),
      bounds: Float64Array.of(minX, minY, minZ, maxX, maxY, maxZ),
      dipoles: new Float64Array(0),
    };
    if (typeof lightweight !== "function" || lightweight(grid)) return grid;
    // Rejected direct grid. Index its existing cubic samples, preserving
    // the signed volume and the already oriented corner normals.
    starts = new Int32Array(strips.length * columns.length + 1);
    buildingIndex = true;
    visitCells();
  }
  if (volume < 0) {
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
  const sections: Int32Array | undefined = retainSections
    ? new Int32Array(4 * (triangles.length / 3)).fill(-1) : undefined;
  const hierarchy: ReturnType<typeof arrangeLoftGrid> = arrangeLoftGrid({
    positions,
    rows: strips.length,
    columns: columns.length,
    source: triangles,
    starts,
    corner: (r, c) => at(strips[r] ?? strips[r - 1]! + 1, columns[c] ?? wide),
    ...(sections && {
      placeSection: (ri: number, ci: number, slot: number): void => {
        const r: number = strips[ri]!;
        const c: number = columns[ci]!;
        sections[4 * slot] = at(r, c);
        sections[4 * slot + 1] = at(r, c + 1);
        sections[4 * slot + 2] = at(r + 1, c + 1);
        sections[4 * slot + 3] = at(r + 1, c);
      },
    }),
  });
  const nodeAreas: Float64Array = new Float64Array(hierarchy.nodes.length / 2);
  const dipoles: Float64Array = sumTriangleDipoles(
    positions,
    hierarchy.triangles,
    hierarchy.nodes,
    nodeAreas,
  );
  const nodeSlabs: Float64Array | undefined = prepareLoftNodeSlabs(
    positions,
    hierarchy.triangles,
    hierarchy.nodes,
    hierarchy.bounds,
    dipoles,
    nodeAreas,
  );
  return {
    detail: sketch.detail,
    reversed: volume < 0,
    positions,
    normals,
    charts,
    phases,
    ...(sketch.places && { places: sketch.places }),
    period: tips ? 0 : n,
    rise,
    ...hierarchy,
    ...(sections && { sections }),
    dipoles,
    triangleCoeffs: prepareLoftTriangleCoeffs(positions, hierarchy.triangles),
    ...(nodeSlabs !== undefined ? { nodeSlabs } : {}),
  };
}
