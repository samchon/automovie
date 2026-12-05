import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import { AutoMovieEngineConstruction } from "./AutoMovieEngineConstruction";
import { isOnSolidChartSegment } from "../internal/solid-construction/isOnSolidChartSegment";

/**
 * Partition existing indexed chart constraints without inventing or welding a
 * point.
 *
 * T junctions and collinear overlaps are split at the caller's existing
 * vertices. Every subconstraint retains all of its original segment indices.
 * Proper crossings require a supplied shared vertex: that vertex belongs to the
 * analytic boundary producer, not a later triangle reconstruction. Periodic
 * edges carry an explicit cover turn, so coincident endpoints on different
 * sheets do not erase winding.
 */
export namespace AutoMovieEngineSolidMeshConstraints {
  /**
   * The identity of an unoriented chart edge, including the cover turn from its
   * first vertex to its second: the same for an edge and its reverse.
   *
   * @returns Its key.
   */
  export function key(edge: IAutoMovieSolidMeshConstraints.ISegment): string {
    return turnKey(edge.a, edge.b, edge.turn);
  }

  /**
   * {@link key} from an edge's parts.
   *
   * @param a The first vertex.
   * @param b The second vertex.
   * @param turn The cover turn from the first vertex to the second.
   * @returns The edge's key.
   */
  export function turnKey(a: number, b: number, turn: number): string {
    return a < b || (a === b && turn > 0)
      ? `${a}/${b}/${turn}`
      : `${b}/${a}/${-turn}`;
  }

  /**
   * The identity of an unoriented vertex pair, whatever cover turn joins it.
   *
   * @param a One vertex.
   * @param b The other vertex.
   * @returns The pair's key.
   */
  export function pairKey(a: number, b: number): string {
    return `${Math.min(a, b)}/${Math.max(a, b)}`;
  }

  /**
   * The midpoint of two chart points, formed without the overflow of adding two
   * extreme coordinates.
   *
   * @param a The first point.
   * @param b The second point.
   * @returns Their midpoint; a coordinate the two share is kept exactly.
   */
  export function midpoint(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
  ): AutoMovieVector2Tuple {
    return [
      a[0] === b[0] ? a[0] : a[0] / 2 + b[0] / 2,
      a[1] === b[1] ? a[1] : a[1] / 2 + b[1] / 2,
    ];
  }

  /**
   * The cover turns of a periodic coordinate that can meet an edge at most one
   * period long: the turn nearest the edge's midpoint and its two neighbours.
   *
   * @param value The coordinate compared, on the chart's second axis.
   * @param first The edge's first coordinate on that axis.
   * @param last The edge's second coordinate on that axis.
   * @param period The second axis' period; omitted on an open chart.
   * @returns The turns; `[0]` on an open chart.
   */
  export function images(
    value: number,
    first: number,
    last: number,
    period: number | undefined,
  ): number[] {
    if (period === undefined) return [0];
    const middle: number = first === last ? first : first / 2 + last / 2;
    const nearest: number = Math.round((middle - value) / period);
    return [nearest - 1, nearest, nearest + 1];
  }

  /** Whether an existing constraint contains this represented chart point. */
  export function contains(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    segments: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    point: Readonly<AutoMovieVector2Tuple>,
    period?: number,
  ): IAutoMovieResult<boolean> {
    if (point.length !== 2 || (period !== undefined && period <= 0))
      return {
        success: false,
        reason: "constraint membership needs coordinates and a positive period",
      };
    for (const segment of segments) {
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
        return {
          success: false,
          reason:
            "constraint membership has an unavailable endpoint or invalid turn",
        };
      const b: Readonly<AutoMovieVector2Tuple> = [
        stored[0],
        stored[1] + segment.turn * (period ?? 0),
      ];
      const shifts: number[] = images(point[1], a[1], b[1], period);
      for (const lift of shifts) {
        const lifted: Readonly<AutoMovieVector2Tuple> = [
          point[0],
          point[1] + lift * (period ?? 0),
        ];
        if (isOnSolidChartSegment(a, b, lifted))
          return { success: true, value: true };
      }
    }
    return { success: true, value: false };
  }

  /**
   * Split already evaluated constraints; return their named premise failure
   * unchanged. Each primitive spans at most one period. Callers segment longer
   * source paths before this operation, as the existing sampled trim/grid
   * producers do.
   */
  export function split(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    segments: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    period?: number,
  ): IAutoMovieResult<IAutoMovieSolidMeshConstraints.IEdge[]> {
    if (period !== undefined && period <= 0)
      return {
        success: false,
        reason: "constraint period must be positive",
      };
    for (const entry of vertices) {
      const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
      if (id < 0 || point.length !== 2)
        return {
          success: false,
          reason: `constraint vertex ${id} needs an original nonnegative ID and chart coordinates`,
        };
    }
    // The vertices by first coordinate: a vertex lies on a segment only inside
    // the segment's own range of it, which no lift changes, so each segment
    // reads that slice instead of every vertex.
    const sorted: [number, Readonly<AutoMovieVector2Tuple>][] = [
      ...vertices,
    ].sort(
      (
        x: [number, Readonly<AutoMovieVector2Tuple>],
        y: [number, Readonly<AutoMovieVector2Tuple>],
      ): number => x[1][0] - y[1][0],
    );
    /** Find the first sorted entry whose x is at least `value`. */
    function from(value: number): number {
      let low: number = 0;
      let high: number = sorted.length;
      while (low < high) {
        const middle: number = (low + high) >> 1;
        if (sorted[middle]![1][0] < value) low = middle + 1;
        else high = middle;
      }
      return low;
    }
    const pieces: Map<string, IAutoMovieSolidMeshConstraints.IEdge> = new Map();
    for (let source: number = 0; source < segments.length; source++) {
      const segment: IAutoMovieSolidMeshConstraints.ISegment =
        segments[source]!;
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
        return {
          success: false,
          reason: `constraint ${source} has an unavailable endpoint or invalid turn`,
        };
      const b: Readonly<AutoMovieVector2Tuple> = [
        stored[0],
        stored[1] + segment.turn * (period ?? 0),
      ];
      if (a[0] === b[0] && a[1] === b[1])
        return {
          success: false,
          reason: `constraint ${source} has no nonzero lifted span`,
        };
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
          return {
            success: false,
            reason: `constraint ${source} must be supplied as single-period primitives`,
          };
      }
      const cuts: Cut[] = [
        { id: segment.a, turn: 0, point: a },
        { id: segment.b, turn: segment.turn, point: b },
      ];
      const highest: number = Math.max(a[0], b[0]);
      for (
        let k: number = from(Math.min(a[0], b[0]));
        k < sorted.length && sorted[k]![1][0] <= highest;
        k++
      ) {
        const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] =
          sorted[k]!;
        const shifts: number[] = images(point[1], a[1], b[1], period);
        for (const turn of shifts) {
          const lifted: Readonly<AutoMovieVector2Tuple> = [
            point[0],
            point[1] + turn * (period ?? 0),
          ];
          if (isOnSolidChartSegment(a, b, lifted))
            cuts.push({ id, turn, point: lifted });
        }
      }
      const axis: 0 | 1 =
        Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
      const direction: number = b[axis] > a[axis] ? 1 : -1;
      cuts.sort(
        (x: Cut, y: Cut): number =>
          direction *
          (x.point[axis] < y.point[axis]
            ? -1
            : x.point[axis] > y.point[axis]
              ? 1
              : 0),
      );
      const ordered: Cut[] = [];
      for (const cut of cuts) {
        const previous: Cut | undefined = ordered[ordered.length - 1];
        if (
          previous !== undefined &&
          previous.point[0] === cut.point[0] &&
          previous.point[1] === cut.point[1]
        ) {
          if (previous.id !== cut.id || previous.turn !== cut.turn)
            return {
              success: false,
              reason: `constraint ${source} has coincident authoritative vertices ${previous.id} and ${cut.id}`,
            };
        } else ordered.push(cut);
      }
      for (let k: number = 1; k < ordered.length; k++) {
        const from: Cut = ordered[k - 1]!;
        const to: Cut = ordered[k]!;
        const forward: boolean =
          from.id < to.id || (from.id === to.id && to.turn > from.turn);
        const edge: IAutoMovieSolidMeshConstraints.ISegment = forward
          ? { a: from.id, b: to.id, turn: to.turn - from.turn }
          : { a: to.id, b: from.id, turn: from.turn - to.turn };
        const key: string = `${edge.a}/${edge.b}/${edge.turn}`;
        const known: IAutoMovieSolidMeshConstraints.IEdge | undefined =
          pieces.get(key);
        if (known === undefined)
          pieces.set(key, { ...edge, sources: [source] });
        else if (known.sources[known.sources.length - 1] !== source)
          known.sources.push(source);
      }
    }
    const edges: IAutoMovieSolidMeshConstraints.IEdge[] = [...pieces.values()];

    // Jolt 7f019b736a52 (AABox::Overlaps, MIT) rejects disjoint closed bounds
    // before a narrow-phase test. Here the second range lives in the selected
    // phase image, so it can only reject a pair after image admission.
    const phasePeriod: number = period ?? 0;
    const prepared: IPreparedSubconstraint[] = edges.map(
      (edge: IAutoMovieSolidMeshConstraints.IEdge): IPreparedSubconstraint => {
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
    for (let i: number = 0; i < prepared.length; i++) {
      const { a, b, minX, maxX, minY, maxY }: IPreparedSubconstraint =
        prepared[i]!;
      for (let j: number = i + 1; j < prepared.length; j++) {
        const other: IPreparedSubconstraint = prepared[j]!;
        if (maxX < other.minX || other.maxX < minX) continue;
        const shifts: number[] = images(other.a[1], a[1], b[1], period);
        for (const turn of shifts) {
          const cy: number = other.a[1] + turn * phasePeriod;
          const dy: number =
            other.target[1] + (turn + other.turn) * phasePeriod;
          if (maxY < Math.min(cy, dy) || Math.max(cy, dy) < minY) continue;
          const c: Readonly<AutoMovieVector2Tuple> = [other.a[0], cy];
          const d: Readonly<AutoMovieVector2Tuple> = [other.target[0], dy];
          const crosses: boolean =
            AutoMovieEngineConstruction.orientSolidChart(a, b, c) * AutoMovieEngineConstruction.orientSolidChart(a, b, d) < 0 &&
            AutoMovieEngineConstruction.orientSolidChart(c, d, a) * AutoMovieEngineConstruction.orientSolidChart(c, d, b) < 0;
          if (crosses)
            return {
              success: false,
              reason: `subconstraints ${i} and ${j} cross without a supplied shared vertex`,
            };
        }
      }
    }
    return { success: true, value: edges };
  }
}

/** Endpoints and closed bounds in a subconstraint's own cover image. */
interface IPreparedSubconstraint {
  a: Readonly<AutoMovieVector2Tuple>;
  b: Readonly<AutoMovieVector2Tuple>;
  target: Readonly<AutoMovieVector2Tuple>;
  turn: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** One indexed point in the universal cover of a periodic chart. */
interface Cut {
  /** Original shared vertex identity. */
  id: number;

  /** Integer period added to that vertex's stored phase. */
  turn: number;

  /** Lifted coordinates, for predicates and ordering only. */
  point: Readonly<AutoMovieVector2Tuple>;
}
