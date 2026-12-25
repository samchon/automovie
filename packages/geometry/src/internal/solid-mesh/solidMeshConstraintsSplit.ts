import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import type { ISolidMeshConstraintsCut } from "./ISolidMeshConstraintsCut";
import type { ISolidMeshConstraintsPreparedSubconstraint } from "./ISolidMeshConstraintsPreparedSubconstraint";
import { MAX_PACKED_TURN_BOUND } from "./MAX_PACKED_TURN_BOUND";
import { solidMeshConstraintsImages } from "./solidMeshConstraintsImages";

export function solidMeshConstraintsSplit(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  segments: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  period?: number,
): IAutoMovieResult<
  IAutoMovieSolidMeshConstraints.IEdge[],
  IAutoMovieGeometryError,
  null
> {
  if (period !== undefined && (!Number.isFinite(period) || period <= 0))
    return refuseGeometry("mesh", "constraint period must be positive");
  const phasePeriod: number = period ?? 0;
  const images: number[] = [];
  let maxId: number = -1;
  const sorted: [number, Readonly<AutoMovieVector2Tuple>][] = [];
  for (const entry of vertices) {
    const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
    if (
      id < 0 ||
      point.length !== 2 ||
      !Number.isFinite(point[0]) ||
      !Number.isFinite(point[1])
    )
      return refuseGeometry(
        "mesh",
        `constraint vertex ${id} needs an original nonnegative ID and chart coordinates`,
      );
    if (id > maxId) maxId = id;
    sorted.push(entry);
  }
  // Sort vertices lexicographically by `(x, y)` so every segment reads only its
  // `x` slice, and constant-`x` station-ring segments binary-search `y` in
  // O(log P) instead of scanning the entire ring in O(P^2).
  sorted.sort(
    (
      x: [number, Readonly<AutoMovieVector2Tuple>],
      y: [number, Readonly<AutoMovieVector2Tuple>],
    ): number => {
      const dx: number = x[1][0] - y[1][0];
      return dx !== 0 ? dx : x[1][1] - y[1][1];
    },
  );
  const sortedLength: number = sorted.length;

  /** Find the first sorted entry whose x is at least `value`. */
  function firstXAtOrAfter(value: number): number {
    let low: number = 0;
    let high: number = sortedLength;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (sorted[mid]![1][0] < value) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  /** Find the first sorted entry whose x is strictly greater than `value`. */
  function firstXAfter(value: number): number {
    let low: number = 0;
    let high: number = sortedLength;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (sorted[mid]![1][0] <= value) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  /** Find the first entry in `[lo, hi)` whose y is at least `value`. */
  function firstYAtOrAfter(lo: number, hi: number, value: number): number {
    let low: number = lo;
    let high: number = hi;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (sorted[mid]![1][1] < value) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  const bound: number = maxId + 1;
  const packTurnSafe: boolean =
    Number.isInteger(bound) && bound > 0 && bound <= MAX_PACKED_TURN_BOUND;
  const pieces: Map<number | string, IAutoMovieSolidMeshConstraints.IEdge> =
    new Map();

  for (let source: number = 0; source < segments.length; source++) {
    const segment: IAutoMovieSolidMeshConstraints.ISegment = segments[source]!;
    const a: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      segment.a,
    );
    const stored: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      segment.b,
    );
    if (
      a === undefined ||
      stored === undefined ||
      (period === undefined && segment.turn !== 0)
    )
      return refuseGeometry(
        "mesh",
        `constraint ${source} has an unavailable endpoint or invalid turn`,
        {
          path: `$input.constraints[${source}]`,
          value: segment,
          expected:
            "Both endpoints exist in the chart and a nonzero turn has a declared period.",
          fix: "Use existing endpoints and give a period for a constraint that crosses the chart seam.",
        },
      );
    const b: Readonly<AutoMovieVector2Tuple> = [
      stored[0],
      stored[1] + segment.turn * phasePeriod,
    ];
    if (a[0] === b[0] && a[1] === b[1])
      return refuseGeometry(
        "mesh",
        `constraint ${source} has no nonzero lifted span`,
      );
    if (period !== undefined) {
      const magnitude: number = Math.max(
        Math.abs(a[1]),
        Math.abs(b[1]),
        period,
      );
      // This reserve admits roundoff in the image-count bound only; it
      // never changes a coordinate or classifies a contact.
      if (
        Math.abs(b[1] / magnitude - a[1] / magnitude) >
        (period / magnitude) * (1 + 16 * Number.EPSILON)
      )
        return refuseGeometry(
          "mesh",
          `constraint ${source} must be supplied as single-period primitives`,
        );
    }
    const cuts: ISolidMeshConstraintsCut[] = [
      { id: segment.a, turn: 0, point: a },
      { id: segment.b, turn: segment.turn, point: b },
    ];
    const minPhase: number = a[1] < b[1] ? a[1] : b[1];
    const maxPhase: number = a[1] > b[1] ? a[1] : b[1];

    if (a[0] === b[0]) {
      // Constant-x segment: all candidate vertices share x = a[0] and are
      // sorted by y inside [xLo, xHi), and every point in [minPhase, maxPhase]
      // is exactly collinear with (a, b).
      const x0: number = a[0];
      const xLo: number = firstXAtOrAfter(x0);
      if (xLo < sortedLength && sorted[xLo]![1][0] === x0) {
        const xHi: number = firstXAfter(x0);
        if (period === undefined) {
          for (
            let k: number = firstYAtOrAfter(xLo, xHi, minPhase);
            k < xHi;
            ++k
          ) {
            const entry: [number, Readonly<AutoMovieVector2Tuple>] = sorted[k]!;
            const raw: number = entry[1][1];
            if (raw > maxPhase) break;
            cuts.push({ id: entry[0], turn: 0, point: [x0, raw] });
          }
        } else {
          const rawMin: number = sorted[xLo]![1][1];
          const rawMax: number = sorted[xHi - 1]![1][1];
          const minTurn: number =
            Math.ceil((minPhase - rawMax) / phasePeriod) - 1;
          const maxTurn: number =
            Math.floor((maxPhase - rawMin) / phasePeriod) + 1;
          if (maxTurn - minTurn <= 8) {
            const middle: number =
              a[1] === b[1] ? a[1] : a[1] / 2 + b[1] / 2;
            for (let turn: number = minTurn; turn <= maxTurn; ++turn) {
              const targetLo: number = minPhase - turn * phasePeriod;
              const margin: number =
                8 *
                Number.EPSILON *
                Math.max(1, Math.abs(targetLo), Math.abs(phasePeriod));
              for (
                let k: number = firstYAtOrAfter(xLo, xHi, targetLo - margin);
                k < xHi;
                ++k
              ) {
                const entry: [number, Readonly<AutoMovieVector2Tuple>] =
                  sorted[k]!;
                const raw: number = entry[1][1];
                const phase: number = raw + turn * phasePeriod;
                if (phase > maxPhase) break;
                if (phase < minPhase) continue;
                const nearest: number = Math.round(
                  (middle - raw) / phasePeriod,
                );
                if (turn < nearest - 1 || turn > nearest + 1) continue;
                cuts.push({ id: entry[0], turn, point: [x0, phase] });
              }
            }
          } else {
            for (let k: number = xLo; k < xHi; ++k) {
              const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] =
                sorted[k]!;
              const raw: number = point[1];
              if (
                (raw < minPhase && raw + phasePeriod > maxPhase) ||
                (raw > maxPhase && raw - phasePeriod < minPhase)
              )
                continue;
              const shifts: number[] = solidMeshConstraintsImages(
                raw,
                a[1],
                b[1],
                period,
                images,
              );
              for (let s: number = 0; s < shifts.length; ++s) {
                const turn: number = shifts[s]!;
                const phase: number = raw + turn * phasePeriod;
                if (phase < minPhase || phase > maxPhase) continue;
                cuts.push({ id, turn, point: [x0, phase] });
              }
            }
          }
        }
      }
    } else {
      const lowest: number = a[0] < b[0] ? a[0] : b[0];
      const highest: number = a[0] > b[0] ? a[0] : b[0];
      for (
        let k: number = firstXAtOrAfter(lowest);
        k < sortedLength && sorted[k]![1][0] <= highest;
        k++
      ) {
        const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] =
          sorted[k]!;
        // The phase images increase with the integer turn. When the closed
        // segment lies strictly between turn zero and its neighbour, no
        // image can cut it. Equality still admits a shared endpoint.
        const raw: number = point[1];
        if (
          (raw < minPhase && raw + phasePeriod > maxPhase) ||
          (raw > maxPhase && raw - phasePeriod < minPhase)
        )
          continue;
        const shifts: number[] = solidMeshConstraintsImages(
          raw,
          a[1],
          b[1],
          period,
          images,
        );
        for (let s: number = 0; s < shifts.length; ++s) {
          const turn: number = shifts[s]!;
          // The sorted slice already enforces the closed x bounds. Reject
          // disjoint phase images before allocating a lifted point.
          const phase: number = raw + turn * phasePeriod;
          if (phase < minPhase || phase > maxPhase) continue;
          const lifted: Readonly<AutoMovieVector2Tuple> = [point[0], phase];
          if (orientSolidChart(a, b, lifted) === 0)
            cuts.push({ id, turn, point: lifted });
        }
      }
    }
    const axis: 0 | 1 =
      Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
    const direction: number = b[axis] > a[axis] ? 1 : -1;
    cuts.sort(
      (x: ISolidMeshConstraintsCut, y: ISolidMeshConstraintsCut): number =>
        direction *
        (x.point[axis] < y.point[axis]
          ? -1
          : x.point[axis] > y.point[axis]
            ? 1
            : 0),
    );
    const ordered: ISolidMeshConstraintsCut[] = [];
    for (let i: number = 0; i < cuts.length; ++i) {
      const cut: ISolidMeshConstraintsCut = cuts[i]!;
      const previous: ISolidMeshConstraintsCut | undefined =
        ordered[ordered.length - 1];
      if (
        previous !== undefined &&
        previous.point[0] === cut.point[0] &&
        previous.point[1] === cut.point[1]
      ) {
        if (previous.id !== cut.id || previous.turn !== cut.turn)
          return refuseGeometry(
            "mesh",
            `constraint ${source} has coincident authoritative vertices ${previous.id} and ${cut.id}`,
          );
      } else ordered.push(cut);
    }
    for (let k: number = 1; k < ordered.length; k++) {
      const fromCut: ISolidMeshConstraintsCut = ordered[k - 1]!;
      const toCut: ISolidMeshConstraintsCut = ordered[k]!;
      const forward: boolean =
        fromCut.id < toCut.id ||
        (fromCut.id === toCut.id && toCut.turn > fromCut.turn);
      const edgeA: number = forward ? fromCut.id : toCut.id;
      const edgeB: number = forward ? toCut.id : fromCut.id;
      const edgeTurn: number = forward
        ? toCut.turn - fromCut.turn
        : fromCut.turn - toCut.turn;
      const key: number | string =
        packTurnSafe &&
        Number.isInteger(edgeA) &&
        Number.isInteger(edgeB) &&
        Number.isInteger(edgeTurn) &&
        edgeA >= 0 &&
        edgeB < bound &&
        edgeTurn >= -1 &&
        edgeTurn <= 1
          ? (edgeA * bound + edgeB) * 3 + (edgeTurn + 1)
          : `${edgeA}/${edgeB}/${edgeTurn}`;
      const known: IAutoMovieSolidMeshConstraints.IEdge | undefined =
        pieces.get(key);
      if (known === undefined)
        pieces.set(key, {
          a: edgeA,
          b: edgeB,
          turn: edgeTurn,
          sources: [source],
        });
      else if (known.sources[known.sources.length - 1] !== source)
        known.sources.push(source);
    }
  }
  const edges: IAutoMovieSolidMeshConstraints.IEdge[] = [...pieces.values()];

  // A proper crossing lies inside both segments. Projected bounds that
  // only touch imply an endpoint or a collinear pair. A vertical segment
  // inside a wider span still needs the exact orientation tests.
  const prepared: ISolidMeshConstraintsPreparedSubconstraint[] = edges.map(
    (
      edge: IAutoMovieSolidMeshConstraints.IEdge,
    ): ISolidMeshConstraintsPreparedSubconstraint => {
      const a: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
      const target: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
      const b: Readonly<AutoMovieVector2Tuple> = [
        target[0],
        target[1] + edge.turn * phasePeriod,
      ];
      return {
        a,
        b,
        target,
        turn: edge.turn,
        minX: Math.min(a[0], b[0]),
        maxX: Math.max(a[0], b[0]),
        minY: Math.min(a[1], b[1]),
        maxY: Math.max(a[1], b[1]),
      };
    },
  );
  const order: number[] = new Array<number>(prepared.length);
  for (let i: number = 0; i < prepared.length; ++i) order[i] = i;
  order.sort((x: number, y: number): number => {
    const diff: number = prepared[x]!.minX - prepared[y]!.minX;
    return diff !== 0 ? diff : x - y;
  });
  let bestI: number = Infinity;
  let bestJ: number = Infinity;
  for (let p: number = 0; p < order.length; ++p) {
    const idxA: number = order[p]!;
    const itemA: ISolidMeshConstraintsPreparedSubconstraint = prepared[idxA]!;
    const maxXA: number = itemA.maxX;
    for (let q: number = p + 1; q < order.length; ++q) {
      const idxB: number = order[q]!;
      const itemB: ISolidMeshConstraintsPreparedSubconstraint = prepared[idxB]!;
      if (itemB.minX >= maxXA) break;
      if (itemB.maxX <= itemA.minX) continue;
      const firstIdx: number = idxA < idxB ? idxA : idxB;
      const secondIdx: number = idxA < idxB ? idxB : idxA;
      if (
        bestI < Infinity &&
        (firstIdx > bestI || (firstIdx === bestI && secondIdx >= bestJ))
      )
        continue;
      const first: ISolidMeshConstraintsPreparedSubconstraint =
        prepared[firstIdx]!;
      const other: ISolidMeshConstraintsPreparedSubconstraint =
        prepared[secondIdx]!;
      const { a, b, minY, maxY }: ISolidMeshConstraintsPreparedSubconstraint =
        first;
      const shifts: number[] = solidMeshConstraintsImages(
        other.a[1],
        a[1],
        b[1],
        period,
        images,
      );
      for (let s: number = 0; s < shifts.length; ++s) {
        const turn: number = shifts[s]!;
        const cy: number = other.a[1] + turn * phasePeriod;
        const dy: number = other.target[1] + (turn + other.turn) * phasePeriod;
        if (maxY <= Math.min(cy, dy) || Math.max(cy, dy) <= minY) continue;
        const c: Readonly<AutoMovieVector2Tuple> = [other.a[0], cy];
        const d: Readonly<AutoMovieVector2Tuple> = [other.target[0], dy];
        const crosses: boolean =
          orientSolidChart(a, b, c) * orientSolidChart(a, b, d) < 0 &&
          orientSolidChart(c, d, a) * orientSolidChart(c, d, b) < 0;
        if (crosses) {
          bestI = firstIdx;
          bestJ = secondIdx;
          break;
        }
      }
    }
  }
  if (bestI < Infinity)
    return refuseGeometry(
      "mesh",
      `subconstraints ${bestI} and ${bestJ} cross without a supplied shared vertex`,
    );
  return { success: true, value: edges };
}
