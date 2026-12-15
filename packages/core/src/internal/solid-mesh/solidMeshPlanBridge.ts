import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { prepareSolidMeshProbeIndex } from "../solid-chart-mesh/prepareSolidMeshProbeIndex";
import { witnessSolidChartTriangle } from "../solid-chart-mesh/witnessSolidChartTriangle";
import { isOnSolidChartSegment } from "../solid-construction/isOnSolidChartSegment";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import { solidMeshConstraintsMidpoint } from "./solidMeshConstraintsMidpoint";
import { solidMeshPlanClear } from "./solidMeshPlanClear";

/**
 * Find the shortest visible bridge from the selected component to another.
 *
 * Length is the face's uniform metric `du^2 + (scale dv)^2`, the one free
 * diagonals are legalized in (`legalizeSolidMesh`; George and Borouchaki
 * 1998); on a periodic annulus that bridges straight across the band. IDs
 * and turn only break exact ties. Ranking by ID instead once left a split band
 * untriangulated (2026-11-08).
 *
 * The search is exact without ranking every pair: each selected vertex's own
 * shortest candidate is tested first, then only candidates strictly shorter
 * than the first visible one. Each keeps its shortest allowed phase image
 * (both at a half-period tie).
 */
export function solidMeshPlanBridge(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  boundaries: readonly ISolidMeshPlanComponent[],
  selected: number,
  keeps: (u: number, v: number) => boolean,
  period: number | undefined,
  occupied: ReadonlySet<string> | undefined,
  scale: number,
): IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment, IAutoMovieGeometryError, null> {
  /** A bridge candidate with its squared metric length. */
  type Ranked = { candidate: IAutoMovieSolidMeshConstraints.ISegment; length: number };
  /** Whether a pair already holds a prior edge, which no bridge may reuse. */
  function taken(a: number, b: number): boolean {
    return occupied?.has(`${Math.min(a, b)}/${Math.max(a, b)}`) === true;
  }
  const edgeIndex: ISolidMeshProbeIndex | undefined =
    edges.length >= 16
      ? (prepareSolidMeshProbeIndex(vertices, edges) ?? undefined)
      : undefined;
  let sortedVertices:
    | {
        readonly ids: Int32Array;
        readonly u: Float64Array;
        readonly v: Float64Array;
      }
    | undefined;
  if (edgeIndex !== undefined && vertices.size >= 16) {
    const entries: [number, Readonly<AutoMovieVector2Tuple>][] = [...vertices];
    let fitsInt32: boolean = true;
    for (let i: number = 0; i < entries.length; ++i) {
      const id: number = entries[i]![0];
      if (!Number.isInteger(id) || id < 0 || id > 0x7fffffff) {
        fitsInt32 = false;
        break;
      }
    }
    if (fitsInt32) {
      entries.sort(
        (
          x: [number, Readonly<AutoMovieVector2Tuple>],
          y: [number, Readonly<AutoMovieVector2Tuple>],
        ): number => {
          const diff: number = x[1][0] - y[1][0];
          return diff !== 0 ? diff : x[0] - y[0];
        },
      );
      const ids: Int32Array = new Int32Array(entries.length);
      const u: Float64Array = new Float64Array(entries.length);
      const v: Float64Array = new Float64Array(entries.length);
      for (let i: number = 0; i < entries.length; ++i) {
        ids[i] = entries[i]![0];
        u[i] = entries[i]![1][0];
        v[i] = entries[i]![1][1];
      }
      sortedVertices = { ids, u, v };
    }
  }
  const selectedVerts: readonly number[] = boundaries[selected]!.walk.vertices;
  const selectedU: Float64Array = new Float64Array(selectedVerts.length);
  const selectedV: Float64Array = new Float64Array(selectedVerts.length);
  for (let i: number = 0; i < selectedVerts.length; ++i) {
    const pt: Readonly<AutoMovieVector2Tuple> = vertices.get(selectedVerts[i]!)!;
    selectedU[i] = pt[0];
    selectedV[i] = pt[1];
  }
  let otherCount: number = 0;
  for (let j: number = 0; j < boundaries.length; ++j)
    if (j !== selected) otherCount += boundaries[j]!.walk.vertices.length;
  const otherVerts: number[] = new Array<number>(otherCount);
  const otherU: Float64Array = new Float64Array(otherCount);
  const otherV: Float64Array = new Float64Array(otherCount);
  let otherCursor: number = 0;
  for (let j: number = 0; j < boundaries.length; ++j) {
    if (j === selected) continue;
    const verts: readonly number[] = boundaries[j]!.walk.vertices;
    for (let k: number = 0; k < verts.length; ++k) {
      const id: number = verts[k]!;
      const pt: Readonly<AutoMovieVector2Tuple> = vertices.get(id)!;
      otherVerts[otherCursor] = id;
      otherU[otherCursor] = pt[0];
      otherV[otherCursor] = pt[1];
      otherCursor += 1;
    }
  }
  const own: Map<number, Ranked> = new Map();
  /** Find row minima, or collect untested candidates before the visible bound. */
  function scan(shorter?: Ranked[], bound?: Ranked): void {
    const span: number = period ?? 0;
    const sCount: number = selectedVerts.length;
    for (let i: number = 0; i < sCount; ++i) {
      const a: number = selectedVerts[i]!;
      // The best unoccupied image already bounds every candidate in this row.
      const best: Ranked | undefined = own.get(a);
      if (shorter !== undefined && (best === undefined ||
          (bound !== undefined && before(best, bound) >= 0))) continue;
      let limit: Ranked | undefined = shorter === undefined ? best : bound;
      const firstU: number = selectedU[i]!;
      const firstV: number = selectedV[i]!;
      for (let j: number = 0; j < otherCount; ++j) {
        const b: number = otherVerts[j]!;
        if (a === b) continue;
        const lastU: number = otherU[j]!;
        const lastV: number = otherV[j]!;
        const du: number = lastU - firstU;
        const duSq: number = du * du;
        // Every lifted image shares this lower bound. Exact ties still need
        // the phase, vertex IDs and turn to establish their total order.
        if (limit !== undefined && duSq > limit.length) continue;
        const nearest: number =
          period === undefined ? 0 : Math.round((firstV - lastV) / period);
        const turnStart: number = period === undefined ? 0 : nearest - 1;
        const turnEnd: number = period === undefined ? 0 : nearest + 1;
        for (let turn: number = turnStart; turn <= turnEnd; ++turn) {
          const phase: number = lastV + turn * span;
          if (period !== undefined && Math.abs(phase - firstV) > period / 2)
            continue;
          const dv: number = scale * (phase - firstV);
          const length: number = duSq + dv * dv;
          if (limit !== undefined && !sooner(a, b, turn, length, limit)) continue;
          if (shorter !== undefined && best?.candidate.b === b && best.candidate.turn === turn)
            continue;
          if (taken(a, b)) continue;
          const ranked: Ranked = { candidate: { a, b, turn }, length };
          if (shorter === undefined) limit = ranked;
          else shorter.push(ranked);
        }
      }
      if (shorter === undefined && limit !== undefined) own.set(a, limit);
    }
  }
  /** Whether a candidate strictly precedes a ranked one in total order. */
  function sooner(
    a: number,
    b: number,
    turn: number,
    length: number,
    than: Ranked,
  ): boolean {
    return (
      (length - than.length ||
        a - than.candidate.a ||
        b - than.candidate.b ||
        turn - than.candidate.turn) < 0
    );
  }
  /** Compare in the exact total order: length, then IDs and turn. */
  function before(x: Ranked, y: Ranked): number {
    return (
      x.length - y.length ||
      x.candidate.a - y.candidate.a ||
      x.candidate.b - y.candidate.b ||
      x.candidate.turn - y.candidate.turn
    );
  }
  /**
   * Admit the first visible bridge of a ranked list.
   *
   * Null lets the search try another list when this one has none.
   */
  function admit(list: Ranked[]): IAutoMovieResult<Ranked | null, IAutoMovieGeometryError, null> {
    list.sort(before);
    for (const ranked of list) {
      const candidate: IAutoMovieSolidMeshConstraints.ISegment = ranked.candidate;
      const first: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.a)!;
      const last: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.b)!;
      const end: Readonly<AutoMovieVector2Tuple> = [
        last[0],
        last[1] + candidate.turn * (period ?? 0),
      ];
      const visible: IAutoMovieResult<boolean, IAutoMovieGeometryError, null> = solidMeshPlanClear(
        vertices,
        edges,
        candidate,
        period,
        edgeIndex,
        sortedVertices,
      );
      if (!visible.success) return visible;
      if (!visible.value) continue;
      const middle: Readonly<AutoMovieVector2Tuple> =
        solidMeshConstraintsMidpoint(first, end);
      if (
        (middle[0] === first[0] && middle[1] === first[1]) ||
        (middle[0] === end[0] && middle[1] === end[1])
      )
        continue;
      if (!isOnSolidChartSegment(first, end, middle)) {
        const witness: IAutoMovieResult<boolean, IAutoMovieGeometryError, null> = witnessSolidChartTriangle(
          vertices,
          edges,
          candidate,
          middle,
          period,
          edgeIndex,
        );
        if (!witness.success) return witness;
        if (!witness.value) continue;
      }
      if (keeps(middle[0], middle[1])) return { success: true, value: ranked };
    }
    return { success: true, value: null };
  }

  // Each selected vertex's own shortest candidate.
  scan();
  const minima: Ranked[] = [...own.values()];
  const first: IAutoMovieResult<Ranked | null, IAutoMovieGeometryError, null> = admit(
    minima,
  );
  if (!first.success) return first;
  const found: Ranked | null = first.value;
  // admit sorts in total order. A visible global minimum ends the search.
  if (found !== null && found === minima[0])
    return { success: true, value: found.candidate };

  // Every other candidate that could still be shorter than it.
  const shorter: Ranked[] = [];
  scan(shorter, found ?? undefined);
  const better: IAutoMovieResult<Ranked | null, IAutoMovieGeometryError, null> = admit(
    shorter,
  );
  if (!better.success) return better;
  const chosen: Ranked | null = better.value ?? found;
  return chosen === null
    ? refuseGeometry(
        "mesh",
        "visibility left a kept boundary without an admitted component bridge",
      )
    : { success: true, value: chosen.candidate };
}
