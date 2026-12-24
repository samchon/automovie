import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometryPriorityQueueOperations from "../../operations/AutoMovieGeometryPriorityQueueOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type { ISolidBoundaryEar } from "./ISolidBoundaryEar";
import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryIdentity } from "./triangulateSolidBoundaryIdentity";
import { triangulateSolidBoundaryLocality } from "./triangulateSolidBoundaryLocality";
import { triangulateSolidBoundaryRepresented } from "./triangulateSolidBoundaryRepresented";
import { triangulateSolidBoundarySeparable } from "./triangulateSolidBoundarySeparable";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
type IBinaryMinHeap<T> = AutoMovieGeometryPriorityQueueOperations.IBinaryMinHeap<T>;
const createBinaryMinHeap = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

export function triangulateSolidBoundary(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  walk: IAutoMovieSolidMeshIncidence.IWalk,
  period?: number,
  indexed: boolean = false,
  occupied?: ReadonlySet<string>,
): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> {
  if (
    walk.winding !== 0 ||
    walk.vertices.length < 3 ||
    walk.vertices.length !== walk.lifts.length
  )
    return refuseGeometry("mesh", "kept boundary needs a zero-winding polygon with at least three occurrences");
  if (period !== undefined && period <= 0)
    return refuseGeometry("mesh", "kept boundary needs a positive period");
  const n: number = walk.vertices.length;
  const corners: ITriangulateSolidBoundaryCorner[] = new Array<ITriangulateSolidBoundaryCorner>(
    n,
  );
  const px: Float64Array = new Float64Array(n);
  const py: Float64Array = new Float64Array(n);
  const cIds: Float64Array = new Float64Array(n);
  const cLifts: Float64Array = new Float64Array(n);
  for (let k: number = 0; k < n; k++) {
    const id: number = walk.vertices[k]!;
    const lift: number = walk.lifts[k]!;
    const stored: Readonly<AutoMovieVector2Tuple> | undefined =
      vertices.get(id);
    if (stored === undefined || (period === undefined && lift !== 0))
      return refuseGeometry("mesh", "kept boundary has an unavailable endpoint or invalid cover occurrence");
    const x: number = stored[0];
    const y: number = stored[1] + lift * (period ?? 0);
    const point: Readonly<AutoMovieVector2Tuple> = [x, y];
    corners[k] = { id, lift, point, original: stored };
    px[k] = x;
    py[k] = y;
    cIds[k] = id;
    cLifts[k] = lift;
  }
  const phaseLimit: number =
    period === undefined ? Infinity : triangulateSolidBoundaryLocality(corners);

  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [];
  const links: Map<string, number> = new Map();
  for (let k: number = 0; k < n; k++) {
    const corner: ITriangulateSolidBoundaryCorner = corners[k]!;
    const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(
      corner,
      corners[(k + 1) % n]!,
    );
    const known: number | undefined = links.get(key);
    if (known !== undefined && known !== turn)
      return refuseGeometry("mesh", "kept boundary projects distinct cover edges onto the same global pair");
    links.set(key, turn);
  }

  // Doubly-linked circular polygon + lazy min-heap ordered by
  // `(arc, id, lift, occurrence)` (matching `triangulateSolidBoundaryPrecedes`
  // with first-occurrence tie-break) + exact blocker and `occupied` key wakeup.
  // Because every popped candidate is evaluated fresh against current `links`
  // and live vertices, the clipped ear sequence is identical to the full scan.
  const prev: Int32Array = new Int32Array(n);
  const next: Int32Array = new Int32Array(n);
  const alive: Uint8Array = new Uint8Array(n);
  const generation: Int32Array = new Int32Array(n);
  const blockedBy: (number[] | undefined)[] = new Array<number[] | undefined>(
    n,
  );
  const waitingOnKey: Map<string, number[]> = new Map();
  for (let k: number = 0; k < n; ++k) {
    prev[k] = k === 0 ? n - 1 : k - 1;
    next[k] = k + 1 === n ? 0 : k + 1;
    alive[k] = 1;
  }

  const ears: IBinaryMinHeap<ISolidBoundaryEar> = createBinaryMinHeap(
    (a: ISolidBoundaryEar, b: ISolidBoundaryEar): boolean => {
      if (a.arc !== b.arc) return a.arc < b.arc;
      const i: number = a.vertex;
      const j: number = b.vertex;
      if (cIds[i] !== cIds[j]) return cIds[i]! < cIds[j]!;
      if (cLifts[i] !== cLifts[j]) return cLifts[i]! < cLifts[j]!;
      return i < j;
    },
  );

  function arcOf(v: number): number {
    const gap: number = Math.abs(prev[v]! - next[v]!);
    const wrap: number = n - gap;
    return gap < wrap ? gap : wrap;
  }

  function enqueue(v: number): void {
    if (alive[v] === 0) return;
    const gen: number = generation[v]! + 1;
    generation[v] = gen;
    ears.push({ vertex: v, arc: arcOf(v), generation: gen });
  }

  function checkEar(v: number): number {
    const aIdx: number = prev[v]!;
    const cIdx: number = next[v]!;
    const a: ITriangulateSolidBoundaryCorner = corners[aIdx]!;
    const b: ITriangulateSolidBoundaryCorner = corners[v]!;
    const c: ITriangulateSolidBoundaryCorner = corners[cIdx]!;
    if (
      a.id === b.id ||
      b.id === c.id ||
      c.id === a.id ||
      orientSolidChart(a.point, b.point, c.point) <= 0
    )
      return -2;
    const ay: number = py[aIdx]!;
    const by: number = py[v]!;
    const cy: number = py[cIdx]!;
    const minY: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
    const maxY: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
    const span: number = maxY - minY;
    if (
      span > phaseLimit ||
      (period !== undefined &&
        (span > period / 2 || (indexed && span === period / 2)))
    )
      return -2;
    const [key, turn]: [string, number] = triangulateSolidBoundaryIdentity(
      a,
      c,
    );
    const hasLink: boolean = links.has(key);
    if (occupied?.has(key) === true && !hasLink) {
      let waiters: number[] | undefined = waitingOnKey.get(key);
      if (waiters === undefined) {
        waiters = [];
        waitingOnKey.set(key, waiters);
      }
      waiters.push(v);
      return -3;
    }
    if (hasLink && links.get(key) !== turn) return -2;
    if (
      !triangulateSolidBoundaryRepresented(a, b, c, period, indexed, phaseLimit)
    )
      return -2;
    const ax: number = px[aIdx]!;
    const bx: number = px[v]!;
    const cx: number = px[cIdx]!;
    const minX: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
    const maxX: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
    let w: number = next[cIdx]!;
    while (w !== aIdx) {
      const x: number = px[w]!;
      const y: number = py[w]!;
      if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
        const candidate: ITriangulateSolidBoundaryCorner = corners[w]!;
        if (
          !(
            (candidate.id === a.id && candidate.lift === a.lift) ||
            (candidate.id === b.id && candidate.lift === b.lift) ||
            (candidate.id === c.id && candidate.lift === c.lift)
          )
        ) {
          const outside: boolean =
            orientSolidChart(a.point, b.point, candidate.point) < 0 ||
            orientSolidChart(b.point, c.point, candidate.point) < 0 ||
            orientSolidChart(c.point, a.point, candidate.point) < 0;
          if (
            !outside ||
            !triangulateSolidBoundarySeparable(a, c, candidate, period, indexed, phaseLimit)
          )
            return w;
        }
      }
      w = next[w]!;
    }
    return -1;
  }

  for (let k: number = 0; k < n; ++k) enqueue(k);

  let remaining: number = n;
  while (remaining >= 3) {
    let clipped: number = -1;
    while (ears.size() > 0) {
      const { vertex: v, generation: gen }: ISolidBoundaryEar = ears.pop();
      if (alive[v] === 0 || gen !== generation[v]!) continue;
      const verdict: number = checkEar(v);
      if (verdict === -1) {
        clipped = v;
        break;
      }
      if (verdict >= 0) {
        let bucket: number[] | undefined = blockedBy[verdict];
        if (bucket === undefined) {
          bucket = [];
          blockedBy[verdict] = bucket;
        }
        bucket.push(v);
      }
    }
    if (clipped < 0) {
      const surviving: number[] = [];
      for (let k: number = 0; k < n; ++k) if (alive[k] === 1) surviving.push(k);
      return refuseGeometry("mesh", `kept boundary has no admitted native-chart ear; state ${JSON.stringify(
        {
          remaining: surviving.map(
            (
              index: number,
            ): {
              occurrence: number;
              id: number;
              lift: number;
              point: Readonly<AutoMovieVector2Tuple>;
            } => ({
              occurrence: index,
              id: corners[index]!.id,
              lift: corners[index]!.lift,
              point: corners[index]!.point,
            }),
          ),
          links: [...links],
          period,
        },
      )}`);
    }
    const aIdx: number = prev[clipped]!;
    const cIdx: number = next[clipped]!;
    const a: ITriangulateSolidBoundaryCorner = corners[aIdx]!;
    const b: ITriangulateSolidBoundaryCorner = corners[clipped]!;
    const c: ITriangulateSolidBoundaryCorner = corners[cIdx]!;
    const lifts: [number, number, number] = [
      0,
      b.lift - a.lift,
      c.lift - a.lift,
    ];
    triangles.push({ vertices: [a.id, b.id, c.id], lifts });
    const e0: [string, number] = triangulateSolidBoundaryIdentity(a, b);
    const e1: [string, number] = triangulateSolidBoundaryIdentity(b, c);
    const e2: [string, number] = triangulateSolidBoundaryIdentity(c, a);
    const k0: string = e0[0];
    const k1: string = e1[0];
    const k2: string = e2[0];
    const new0: boolean = !links.has(k0);
    links.set(k0, e0[1]);
    const new1: boolean = !links.has(k1);
    links.set(k1, e1[1]);
    const new2: boolean = !links.has(k2);
    links.set(k2, e2[1]);
    alive[clipped] = 0;
    next[aIdx] = cIdx;
    prev[cIdx] = aIdx;
    --remaining;
    if (remaining < 3) break;
    enqueue(aIdx);
    enqueue(cIdx);
    const unblocked: number[] | undefined = blockedBy[clipped];
    if (unblocked !== undefined) {
      blockedBy[clipped] = undefined;
      for (let i: number = 0; i < unblocked.length; ++i) enqueue(unblocked[i]!);
    }
    if (new0) {
      const waiters: number[] | undefined = waitingOnKey.get(k0);
      if (waiters !== undefined) {
        waitingOnKey.delete(k0);
        for (let j: number = 0; j < waiters.length; ++j) enqueue(waiters[j]!);
      }
    }
    if (new1) {
      const waiters: number[] | undefined = waitingOnKey.get(k1);
      if (waiters !== undefined) {
        waitingOnKey.delete(k1);
        for (let j: number = 0; j < waiters.length; ++j) enqueue(waiters[j]!);
      }
    }
    if (new2) {
      const waiters: number[] | undefined = waitingOnKey.get(k2);
      if (waiters !== undefined) {
        waitingOnKey.delete(k2);
        for (let j: number = 0; j < waiters.length; ++j) enqueue(waiters[j]!);
      }
    }
  }
  return { success: true, value: triangles };
}
