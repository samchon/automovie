import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySolidChartMeshOperations } from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { prepareSolidMeshTurnKey } from "../solid-mesh/prepareSolidMeshTurnKey";
import type { IInsertSolidMeshPointsBoundary } from "./IInsertSolidMeshPointsBoundary";
import type { IInsertSolidMeshPointsHit } from "./IInsertSolidMeshPointsHit";
import { incircleSolidChart } from "./incircleSolidChart";
import { insertSolidMeshPointsAdmitted } from "./insertSolidMeshPointsAdmitted";
import { insertSolidMeshPointsDescribe } from "./insertSolidMeshPointsDescribe";
import { insertSolidMeshPointsSide } from "./insertSolidMeshPointsSide";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

export function insertSolidMeshPoints(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  keeps: (u: number, v: number) => boolean,
  period?: number,
  indexed: boolean = false,
): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> {
  if (period !== undefined && period <= 0)
    return refuseGeometry("mesh", "interior insertion needs a positive period");

  const constrained: Set<number> = new Set();
  let maxId: number = -1;
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    constrained.add(edge.a);
    constrained.add(edge.b);
    if (edge.a > maxId) maxId = edge.a;
    if (edge.b > maxId) maxId = edge.b;
  }
  let uMin: number = Infinity;
  let uMax: number = -Infinity;
  let vMin: number = Infinity;
  let vMax: number = -Infinity;
  for (const [id, point] of vertices) {
    if (id > maxId) maxId = id;
    const u: number = point[0];
    const v: number = point[1];
    if (u < uMin) uMin = u;
    if (u > uMax) uMax = u;
    if (v < vMin) vMin = v;
    if (v > vMax) vMax = v;
  }
  for (let i: number = 0; i < triangles.length; ++i) {
    const verts: readonly [number, number, number] = triangles[i]!.vertices;
    if (verts[0] > maxId) maxId = verts[0];
    if (verts[1] > maxId) maxId = verts[1];
    if (verts[2] > maxId) maxId = verts[2];
  }

  const turnKey: (a: number, b: number, turn: number) => number | string =
    prepareSolidMeshTurnKey(maxId + 1);
  const sourceEdges: Set<number | string> = new Set();
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    sourceEdges.add(turnKey(edge.a, edge.b, edge.turn));
  }

  const slots: (IAutoMovieSolidMeshPlan.ITriangle | null)[] = new Array<
    IAutoMovieSolidMeshPlan.ITriangle | null
  >(triangles.length);
  const present: Set<number> = new Set();
  for (let i: number = 0; i < triangles.length; ++i) {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[i]!;
    const v0: number = triangle.vertices[0];
    const v1: number = triangle.vertices[1];
    const v2: number = triangle.vertices[2];
    slots[i] = {
      vertices: [v0, v1, v2],
      lifts: [triangle.lifts[0], triangle.lifts[1], triangle.lifts[2]],
    };
    present.add(v0);
    present.add(v1);
    present.add(v2);
  }

  // Fast exit when no vertex needs insertion.
  let hasPending: boolean = false;
  for (const [id] of vertices) {
    if (!present.has(id) && !constrained.has(id)) {
      hasPending = true;
      break;
    }
  }
  if (!hasPending) {
    return {
      success: true,
      value: slots as IAutoMovieSolidMeshPlan.ITriangle[],
    };
  }

  // Incremental packed-key edge adjacency and spatial grid index.
  const adjacency: Map<number | string, number[]> = new Map();
  let nonManifoldEdge: boolean = false;

  const uSpan: number = uMax - uMin;
  const vSpan: number = vMax - vMin;
  const useGridU: boolean = uSpan > 0 && uSpan !== Infinity;
  const useGrid2D: boolean =
    period === undefined && useGridU && vSpan > 0 && vSpan !== Infinity;
  const gridU: number = !useGridU
    ? 1
    : useGrid2D
      ? Math.max(1, Math.min(128, Math.ceil(Math.sqrt(vertices.size))))
      : Math.max(1, Math.min(512, Math.ceil(Math.sqrt(vertices.size) * 2)));
  const gridV: number = useGrid2D ? gridU : 1;
  const bucketCount: number = gridU * gridV;
  const buckets: number[][] = Array.from(
    { length: bucketCount },
    (): number[] => [],
  );
  // Per-slot recorded bucket ranges [bu0, bu1, bv0, bv1] for O(1) incremental unlinking.
  const slotRanges: number[] = new Array<number>(slots.length * 4);

  function bucketU(u: number): number {
    if (!useGridU) return 0;
    const raw: number = Math.floor(((u - uMin) / uSpan) * gridU);
    return raw <= 0 ? 0 : raw >= gridU ? gridU - 1 : raw;
  }

  function bucketV(v: number): number {
    if (!useGrid2D) return 0;
    const raw: number = Math.floor(((v - vMin) / vSpan) * gridV);
    return raw <= 0 ? 0 : raw >= gridV ? gridV - 1 : raw;
  }

  function edgeIdentity(
    triangle: IAutoMovieSolidMeshPlan.ITriangle,
    corner: number,
  ): number | string {
    const next: number = corner === 2 ? 0 : corner + 1;
    return turnKey(
      triangle.vertices[corner]!,
      triangle.vertices[next]!,
      triangle.lifts[next]! - triangle.lifts[corner]!,
    );
  }

  function indexTriangle(slot: number): void {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = slots[slot]!;
    for (let k: number = 0; k < 3; ++k) {
      const key: number | string = edgeIdentity(triangle, k);
      let owners: number[] | undefined = adjacency.get(key);
      if (owners === undefined) {
        owners = [slot];
        adjacency.set(key, owners);
      } else {
        owners.push(slot);
        if (owners.length > 2) nonManifoldEdge = true;
      }
    }
    const p0: Readonly<AutoMovieVector2Tuple> = vertices.get(triangle.vertices[0])!;
    const p1: Readonly<AutoMovieVector2Tuple> = vertices.get(triangle.vertices[1])!;
    const p2: Readonly<AutoMovieVector2Tuple> = vertices.get(triangle.vertices[2])!;
    const minU: number = Math.min(p0[0], p1[0], p2[0]);
    const maxU: number = Math.max(p0[0], p1[0], p2[0]);
    const bu0: number = bucketU(minU);
    const bu1: number = bucketU(maxU);
    let bv0: number = 0;
    let bv1: number = 0;
    if (useGrid2D) {
      const minV: number = Math.min(p0[1], p1[1], p2[1]);
      const maxV: number = Math.max(p0[1], p1[1], p2[1]);
      bv0 = bucketV(minV);
      bv1 = bucketV(maxV);
    }
    const base: number = 4 * slot;
    slotRanges[base] = bu0;
    slotRanges[base + 1] = bu1;
    slotRanges[base + 2] = bv0;
    slotRanges[base + 3] = bv1;
    for (let bv: number = bv0; bv <= bv1; ++bv) {
      const rowOff: number = bv * gridU;
      for (let bu: number = bu0; bu <= bu1; ++bu)
        buckets[rowOff + bu]!.push(slot);
    }
  }

  function unindexTriangle(slot: number): void {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = slots[slot]!;
    for (let k: number = 0; k < 3; ++k) {
      const key: number | string = edgeIdentity(triangle, k);
      const owners: number[] | undefined = adjacency.get(key);
      if (owners === undefined) continue;
      for (let i: number = owners.length - 1; i >= 0; --i) {
        if (owners[i] === slot) {
          owners.splice(i, 1);
          break;
        }
      }
      if (owners.length === 0) adjacency.delete(key);
    }
    const base: number = 4 * slot;
    const bu0: number = slotRanges[base]!;
    const bu1: number = slotRanges[base + 1]!;
    const bv0: number = slotRanges[base + 2]!;
    const bv1: number = slotRanges[base + 3]!;
    for (let bv: number = bv0; bv <= bv1; ++bv) {
      const rowOff: number = bv * gridU;
      for (let bu: number = bu0; bu <= bu1; ++bu) {
        const list: number[] = buckets[rowOff + bu]!;
        const at: number = list.indexOf(slot);
        if (at >= 0) {
          const last: number = list.pop()!;
          if (at < list.length) list[at] = last;
        }
      }
    }
    slots[slot] = null;
  }

  function appendTriangle(triangle: IAutoMovieSolidMeshPlan.ITriangle): void {
    const slot: number = slots.length;
    slots.push(triangle);
    indexTriangle(slot);
  }

  for (let i: number = 0; i < slots.length; ++i) indexTriangle(i);

  const phasePeriod: number = period ?? 0;

  function locatePoint(
    point: Readonly<AutoMovieVector2Tuple>,
  ): IAutoMovieResult<IInsertSolidMeshPointsHit[], IAutoMovieGeometryError, null> {
    const hits: IInsertSolidMeshPointsHit[] = [];
    const pu: number = point[0];
    const pv: number = point[1];
    const candidateList: number[] =
      buckets[bucketV(pv) * gridU + bucketU(pu)]!;
    for (let ci: number = 0; ci < candidateList.length; ++ci) {
      const index: number = candidateList[ci]!;
      const triangle: IAutoMovieSolidMeshPlan.ITriangle = slots[index]!;
      const p0: Readonly<AutoMovieVector2Tuple> = vertices.get(
        triangle.vertices[0],
      )!;
      const p1: Readonly<AutoMovieVector2Tuple> = vertices.get(
        triangle.vertices[1],
      )!;
      const p2: Readonly<AutoMovieVector2Tuple> = vertices.get(
        triangle.vertices[2],
      )!;
      const u0: number = p0[0];
      const u1: number = p1[0];
      const u2: number = p2[0];
      if ((pu < u0 && pu < u1 && pu < u2) || (pu > u0 && pu > u1 && pu > u2))
        continue;
      if (useGrid2D) {
        const v0: number = p0[1];
        const v1: number = p1[1];
        const v2: number = p2[1];
        if ((pv < v0 && pv < v1 && pv < v2) || (pv > v0 && pv > v1 && pv > v2))
          continue;
      }
      const l0: number = triangle.lifts[0];
      const l1: number = triangle.lifts[1];
      const l2: number = triangle.lifts[2];
      const first: number = p0[1] + l0 * phasePeriod;
      const nearest: number =
        period === undefined ? 0 : Math.round((first - pv) / period);
      const startLift: number = period === undefined ? 0 : nearest - 1;
      const endLift: number = period === undefined ? 0 : nearest + 1;
      let contained: boolean = false;
      for (let lift: number = startLift; lift <= endLift; ++lift) {
        const c0: AutoMovieVector2Tuple = [u0, p0[1] + (l0 - lift) * phasePeriod];
        const c1: AutoMovieVector2Tuple = [u1, p1[1] + (l1 - lift) * phasePeriod];
        const s0: number = orientSolidChart(c0, c1, point);
        if (s0 < 0) continue;
        const c2: AutoMovieVector2Tuple = [u2, p2[1] + (l2 - lift) * phasePeriod];
        const s1: number = orientSolidChart(c1, c2, point);
        if (s1 < 0) continue;
        const s2: number = orientSolidChart(c2, c0, point);
        if (s2 < 0) continue;
        if (contained)
          return refuseGeometry(
            "mesh",
            "interior point has ambiguous periodic triangle occurrences",
          );
        if ((s0 === 0 ? 1 : 0) + (s1 === 0 ? 1 : 0) + (s2 === 0 ? 1 : 0) > 1)
          return refuseGeometry(
            "mesh",
            "interior point coincides with another authoritative vertex",
          );
        hits.push({ index, lift, signs: [s0, s1, s2], chart: [c0, c1, c2] });
        contained = true;
      }
    }
    if (hits.length > 1)
      hits.sort(
        (a: IInsertSolidMeshPointsHit, b: IInsertSolidMeshPointsHit): number =>
          a.index - b.index,
      );
    return { success: true, value: hits };
  }

  function compactSlots(): IAutoMovieSolidMeshPlan.ITriangle[] {
    const out: IAutoMovieSolidMeshPlan.ITriangle[] = [];
    for (let i: number = 0; i < slots.length; ++i) {
      const triangle: IAutoMovieSolidMeshPlan.ITriangle | null = slots[i]!;
      if (triangle !== null) out.push(triangle);
    }
    return out;
  }

  function expandCavity(
    hits: readonly IInsertSolidMeshPointsHit[],
    id: number,
    point: Readonly<AutoMovieVector2Tuple>,
  ): IAutoMovieResult<
    { readonly removed: readonly number[]; readonly added: IAutoMovieSolidMeshPlan.ITriangle[] } | null,
    IAutoMovieGeometryError,
    null
  > {
    if (nonManifoldEdge)
      return refuseGeometry(
        "mesh",
        "interior cavity needs manifold original diagonal incidence",
      );
    const selected: Map<number, Pick<IInsertSolidMeshPointsHit, "index" | "lift">> =
      new Map();
    const boundary: Map<number | string, IInsertSolidMeshPointsBoundary> =
      new Map();
    const pending: IInsertSolidMeshPointsBoundary[] = [];
    function add(
      hit: Pick<IInsertSolidMeshPointsHit, "index" | "lift">,
    ): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
      const previousHit:
        | Pick<IInsertSolidMeshPointsHit, "index" | "lift">
        | undefined = selected.get(hit.index);
      if (previousHit !== undefined)
        return previousHit.lift === hit.lift
          ? { success: true, value: null }
          : refuseGeometry(
              "mesh",
              "interior cavity wraps into incompatible point sheets",
            );
      selected.set(hit.index, hit);
      const triangle: IAutoMovieSolidMeshPlan.ITriangle = slots[hit.index]!;
      for (let k: number = 0; k < 3; ++k) {
        const next: number = k === 2 ? 0 : k + 1;
        const edge: IInsertSolidMeshPointsBoundary = {
          a: triangle.vertices[k]!,
          b: triangle.vertices[next]!,
          first: triangle.lifts[k]! - hit.lift,
          last: triangle.lifts[next]! - hit.lift,
        };
        const identity: number | string = turnKey(
          edge.a,
          edge.b,
          edge.last - edge.first,
        );
        const previous: IInsertSolidMeshPointsBoundary | undefined =
          boundary.get(identity);
        if (previous !== undefined) {
          if (sourceEdges.has(identity))
            return refuseGeometry(
              "mesh",
              "interior cavity would erase an original source constraint",
            );
          if (
            previous.a !== edge.b ||
            previous.b !== edge.a ||
            previous.first !== edge.last ||
            previous.last !== edge.first
          )
            return refuseGeometry(
              "mesh",
              "interior cavity has incompatible directed cover incidence",
            );
          boundary.delete(identity);
        } else {
          boundary.set(identity, edge);
          pending.push(edge);
        }
      }
      return { success: true, value: null };
    }
    for (let h: number = 0; h < hits.length; ++h) {
      const added: IAutoMovieResult<null, IAutoMovieGeometryError, null> = add(
        hits[h]!,
      );
      if (!added.success) return added;
    }
    for (let cursor: number = 0; cursor < pending.length; ++cursor) {
      const edge: IInsertSolidMeshPointsBoundary = pending[cursor]!;
      const identity: number | string = turnKey(
        edge.a,
        edge.b,
        edge.last - edge.first,
      );
      if (boundary.get(identity) !== edge) continue;
      const visible: boolean = insertSolidMeshPointsAdmitted(
        vertices,
        edge,
        point,
        period,
        indexed,
      );
      if (sourceEdges.has(identity)) {
        if (visible) continue;
        return { success: true, value: null };
      }
      const owners: number[] | undefined = adjacency.get(identity);
      let next: number | undefined;
      if (owners !== undefined) {
        for (let oi: number = 0; oi < owners.length; ++oi) {
          const candidate: number = owners[oi]!;
          if (!selected.has(candidate)) {
            next = candidate;
            break;
          }
        }
      }
      if (next === undefined) {
        if (visible) continue;
        return { success: true, value: null };
      }
      const triangle: IAutoMovieSolidMeshPlan.ITriangle = slots[next]!;
      const at: number =
        triangle.vertices[0] === edge.a
          ? 0
          : triangle.vertices[1] === edge.a
            ? 1
            : triangle.vertices[2] === edge.a
              ? 2
              : -1;
      if (at < 0)
        return refuseGeometry(
          "mesh",
          "interior cavity neighbour lost its shared original endpoint",
        );
      const lift: number = triangle.lifts[at]! - edge.first;
      if (visible) {
        const p0: Readonly<AutoMovieVector2Tuple> = vertices.get(triangle.vertices[0])!;
        const p1: Readonly<AutoMovieVector2Tuple> = vertices.get(triangle.vertices[1])!;
        const p2: Readonly<AutoMovieVector2Tuple> = vertices.get(triangle.vertices[2])!;
        const c0: AutoMovieVector2Tuple = [p0[0], p0[1] + (triangle.lifts[0] - lift) * phasePeriod];
        const c1: AutoMovieVector2Tuple = [p1[0], p1[1] + (triangle.lifts[1] - lift) * phasePeriod];
        const c2: AutoMovieVector2Tuple = [p2[0], p2[1] + (triangle.lifts[2] - lift) * phasePeriod];
        if (incircleSolidChart(c0, c1, c2, point) <= 0) continue;
      }
      const added: IAutoMovieResult<null, IAutoMovieGeometryError, null> = add({
        index: next,
        lift,
      });
      if (!added.success) return added;
    }
    const retained: Set<string> = new Set();
    for (const edge of boundary.values()) {
      retained.add(`${edge.a}/${edge.first}`);
      retained.add(`${edge.b}/${edge.last}`);
    }
    for (const hit of selected.values()) {
      const triangle: IAutoMovieSolidMeshPlan.ITriangle = slots[hit.index]!;
      for (let k: number = 0; k < 3; ++k) {
        if (
          !retained.has(
            `${triangle.vertices[k]}/${triangle.lifts[k]! - hit.lift}`,
          )
        )
          return { success: true, value: null };
      }
    }
    const addedTriangles: IAutoMovieSolidMeshPlan.ITriangle[] = [];
    for (const edge of boundary.values()) {
      addedTriangles.push({
        vertices: [id, edge.a, edge.b],
        lifts: [0, edge.first, edge.last],
      });
    }
    return {
      success: true,
      value: { removed: [...selected.keys()], added: addedTriangles },
    };
  }

  for (const [id, point] of vertices) {
    if (present.has(id) || constrained.has(id) || !keeps(point[0], point[1]))
      continue;
    const located: IAutoMovieResult<
      IInsertSolidMeshPointsHit[],
      IAutoMovieGeometryError,
      null
    > = locatePoint(point);
    const hits: IInsertSolidMeshPointsHit[] = !located.success
      ? []
      : located.value;

    /*
     * A named refusal with the inserted point and the triangles that located
     * it.
     */
    function refuse(
      failure: string | IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>,
    ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
      const dense: IAutoMovieSolidMeshPlan.ITriangle[] = [];
      const remap: Map<number, number> = new Map();
      for (let i: number = 0; i < slots.length; ++i) {
        const tri: IAutoMovieSolidMeshPlan.ITriangle | null = slots[i]!;
        if (tri !== null) {
          remap.set(i, dense.length);
          dense.push(tri);
        }
      }
      const remappedHits: IInsertSolidMeshPointsHit[] = hits.map(
        (hit: IInsertSolidMeshPointsHit): IInsertSolidMeshPointsHit => ({
          ...hit,
          index: remap.get(hit.index) ?? hit.index,
        }),
      );
      const describe = (detail: string): string =>
        insertSolidMeshPointsDescribe(
          detail,
          vertices,
          dense,
          remappedHits,
          id,
          point,
          period,
          indexed,
        );
      return typeof failure === "string"
        ? refuseGeometry("mesh", describe(failure), {
            path: "$input.vertices",
            value: id,
          })
        : mapGeometryFailureReason(failure, describe);
    }
    if (!located.success) return refuse(located);
    if (hits.length === 0 || hits.length > 2)
      return refuse(
        "kept interior point has no unique manifold containing population",
      );

    // A zero sign names the side the point lies on; a strict interior point has none.
    const onEdges: number[] = hits.map(
      (hit: IInsertSolidMeshPointsHit): number =>
        hit.signs.findIndex((sign: number): boolean => sign === 0),
    );
    if (hits.length === 1 && onEdges[0] !== -1)
      return refuse(
        "interior point hits an unshared boundary without an authoritative subdivision",
      );
    if (
      hits.length === 2 &&
      (onEdges.some((edge: number): boolean => edge === -1) ||
        edgeIdentity(slots[hits[0]!.index]!, onEdges[0]!) !==
          edgeIdentity(slots[hits[1]!.index]!, onEdges[1]!))
    )
      return refuse("interior point does not share one original diagonal");
    if (
      hits.length === 2 &&
      sourceEdges.has(edgeIdentity(slots[hits[0]!.index]!, onEdges[0]!))
    )
      return refuse(
        "interior point needs an authoritative source-edge subdivision",
      );

    // Both triangles must meet the point in one sheet: the diagonal's first endpoint in one is the second in the other, both relative to the point.
    if (hits.length === 2) {
      const first: IAutoMovieSolidMeshPlan.ITriangle = slots[hits[0]!.index]!;
      const second: IAutoMovieSolidMeshPlan.ITriangle = slots[hits[1]!.index]!;
      if (
        first.lifts[onEdges[0]!]! - hits[0]!.lift !==
        second.lifts[(onEdges[1]! + 1) % 3]! - hits[1]!.lift
      )
        return refuse(
          "interior point meets one diagonal in incompatible point sheets",
        );
    }

    // Every side but the one the point lies on joins the point: three triangles inside, two on each side of a diagonal.
    const made: IAutoMovieSolidMeshPlan.ITriangle[] = [];
    for (let h: number = 0; h < hits.length; ++h)
      for (let k: number = 0; k < 3; ++k) {
        if (k === onEdges[h]) continue;
        const triangle: IAutoMovieResult<
          IAutoMovieSolidMeshPlan.ITriangle,
          IAutoMovieGeometryError,
          null
        > = insertSolidMeshPointsSide(
          slots[hits[h]!.index]!,
          hits[h]!,
          k,
          id,
          point,
          period,
          indexed,
        );
        if (!triangle.success) return refuse(triangle);
        made.push(triangle.value);
      }
    const thin: boolean = made.some(
      (triangle: IAutoMovieSolidMeshPlan.ITriangle): boolean =>
        !insertSolidMeshPointsAdmitted(
          vertices,
          {
            a: triangle.vertices[1]!,
            b: triangle.vertices[2]!,
            first: triangle.lifts[1]!,
            last: triangle.lifts[2]!,
          },
          point,
          period,
          indexed,
        ),
    );
    const expanded = expandCavity(hits, id, point);
    // Only a thin split needs its cavity, so only a thin split's cavity can refuse; a strict split stands where its Delaunay cavity
    // cannot be represented.
    if (!expanded.success && thin) return refuse(expanded);
    // A strict cavity cannot cross a source constraint or erase an original point. Keep
    // the exact split in that case; the planner reads its constraint region for membership.
    if (expanded.success && expanded.value !== null) {
      for (let r: number = 0; r < expanded.value.removed.length; ++r)
        unindexTriangle(expanded.value.removed[r]!);
      for (let a: number = 0; a < expanded.value.added.length; ++a)
        appendTriangle(expanded.value.added[a]!);
    } else {
      for (let h: number = 0; h < hits.length; ++h)
        unindexTriangle(hits[h]!.index);
      for (let a: number = 0; a < made.length; ++a)
        appendTriangle(made[a]!);
    }
    present.add(id);
  }
  return { success: true, value: compactSlots() };
}
