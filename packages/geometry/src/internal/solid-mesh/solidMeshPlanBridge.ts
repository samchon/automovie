import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { witnessSolidChartTriangle } from "../solid-chart-mesh/witnessSolidChartTriangle";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import type { ISolidMeshPlanSortedVertices } from "./ISolidMeshPlanSortedVertices";
import { solidMeshPlanClear } from "./solidMeshPlanClear";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const isOnSolidChartSegment = AutoMovieGeometrySolidConstructionOperations.isOnSolidChartSegment;
const solidMeshConstraintsMidpoint = AutoMovieGeometrySolidMeshOperations.solidMeshConstraintsMidpoint;

/**
 * Find the shortest visible bridge from the selected component to another.
 *
 * Length is the face's uniform metric `du^2 + (scale dv)^2`, the one free
 * diagonals are legalized in (`legalizeSolidMesh`; George and Borouchaki
 * 1998); on a periodic annulus that bridges straight across the band. IDs
 * and turn only break exact ties. A bridge that is not the shortest one can cut
 * off a part of the band that no later bridge reaches.
 *
 * The search is exact without ranking every pair: each selected vertex's own
 * shortest candidate is tested first, then only candidates strictly shorter
 * than the first visible one. Each keeps its shortest allowed phase image
 * (both at a half-period tie).
 *
 * The caller prepares `edgeIndex` over exactly `edges` and `sortedVertices`
 * over `vertices`, and keeps them across bridges: vertices never change, and
 * each bridge adds one edge.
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
  edgeIndex: ISolidMeshProbeIndex | undefined,
  sortedVertices: ISolidMeshPlanSortedVertices | undefined,
): IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment, IAutoMovieGeometryError, null> {
  /** A bridge candidate with its squared metric length. */
  type Ranked = { candidate: IAutoMovieSolidMeshConstraints.ISegment; length: number };
  const hasOccupied: boolean = occupied !== undefined && occupied.size > 0;
  /** Whether a pair already holds a prior edge, which no bridge may reuse. */
  function taken(a: number, b: number): boolean {
    if (!hasOccupied) return false;
    return occupied!.has(a < b ? `${a}/${b}` : `${b}/${a}`);
  }
  const selectedVerts: readonly number[] = boundaries[selected]!.walk.vertices;
  const selectedU: Float64Array = new Float64Array(selectedVerts.length);
  const selectedV: Float64Array = new Float64Array(selectedVerts.length);
  for (let i: number = 0; i < selectedVerts.length; ++i) {
    const pt: Readonly<AutoMovieVector2Tuple> = vertices.get(
      selectedVerts[i]!,
    )!;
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
    const halfPeriod: number = span / 2;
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
          if (period !== undefined && Math.abs(phase - firstV) > halfPeriod)
            continue;
          const dv: number = scale * (phase - firstV);
          const length: number = duSq + dv * dv;
          if (limit !== undefined && !sooner(a, b, turn, length, limit))
            continue;
          if (
            shorter !== undefined &&
            best?.candidate.b === b &&
            best.candidate.turn === turn
          )
            continue;
          if (hasOccupied && taken(a, b)) continue;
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
  function admit(
    list: Ranked[],
  ): IAutoMovieResult<Ranked | null, IAutoMovieGeometryError, null> {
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
