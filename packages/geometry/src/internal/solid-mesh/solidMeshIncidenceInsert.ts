import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";

type ISolidMeshIncidenceHalfedge = AutoMovieGeometrySolidMeshOperations.ISolidMeshIncidenceHalfedge;
type ISolidMeshIncidenceState = AutoMovieGeometrySolidMeshOperations.ISolidMeshIncidenceState;
const solidMeshIncidenceOrder = AutoMovieGeometrySolidMeshOperations.solidMeshIncidenceOrder;
const solidMeshIncidenceTrace = AutoMovieGeometrySolidMeshOperations.solidMeshIncidenceTrace;

/**
 * Add one segment to prepared incidence, tracing only the walks it changes.
 *
 * A new edge changes successors only around its two endpoints, so only the
 * walks through its two halfedges are traced again (edge insertion in a doubly
 * connected edge list; de Berg et al., Computational Geometry: Algorithms and
 * Applications, 3rd ed., 2008, section 2.3). The result equals
 * `solidMeshIncidencePrepare` over the segments with this one appended.
 *
 * The state must come from the same vertices and period. It is updated in
 * place: keep the result, or after null discard the state. Null leaves the
 * case to the full read: a missing endpoint, a turn without a period, a loop,
 * an unrepresentable lifted direction or an overlapping outgoing direction.
 */
export function solidMeshIncidenceInsert(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  state: ISolidMeshIncidenceState,
  segment: IAutoMovieSolidMeshConstraints.ISegment,
  period?: number,
): ISolidMeshIncidenceState | null {
  const a: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
    segment.a,
  );
  const b: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
    segment.b,
  );
  if (
    a === undefined ||
    b === undefined ||
    segment.a === segment.b ||
    (period === undefined && segment.turn !== 0)
  )
    return null;
  const forward: Readonly<AutoMovieVector2Tuple> = [
    b[0],
    b[1] + segment.turn * (period ?? 0),
  ];
  const reverse: Readonly<AutoMovieVector2Tuple> = [
    a[0],
    a[1] - segment.turn * (period ?? 0),
  ];
  if (
    (a[0] === forward[0] && a[1] === forward[1]) ||
    (b[0] === reverse[0] && b[1] === reverse[1])
  )
    return null;
  const { halves, around, next }: ISolidMeshIncidenceState = state;
  const index: number = halves.length;
  const added: ISolidMeshIncidenceHalfedge[] = [
    {
      from: segment.a,
      to: segment.b,
      turn: segment.turn,
      twin: index + 1,
      end: forward,
    },
    {
      from: segment.b,
      to: segment.a,
      turn: -segment.turn,
      twin: index,
      end: reverse,
    },
  ];
  const ends: [number, Readonly<AutoMovieVector2Tuple>, number][] = [
    [segment.a, a, index],
    [segment.b, b, index + 1],
  ];
  const lists: number[][] = [];
  for (const entry of ends) {
    const [vertex, origin, outgoing]: [number, Readonly<AutoMovieVector2Tuple>, number] = entry;
    // Sort from segment order, as the full read does.
    const list: number[] = [...(around.get(vertex) ?? [])].sort(
      (x: number, y: number): number => x - y,
    );
    list.push(outgoing);
    list.sort(
      (x: number, y: number): number =>
        solidMeshIncidenceOrder(origin, end(x), end(y)) || x - y,
    );
    for (let k: number = 1; k < list.length; k++)
      if (
        solidMeshIncidenceOrder(origin, end(list[k - 1]!), end(list[k]!)) ===
        0
      )
        return null;
    lists.push(list);
  }
  halves.push(...added);
  next.push(index, index + 1);
  for (let e: number = 0; e < ends.length; e++) {
    const list: number[] = lists[e]!;
    around.set(ends[e]![0], list);
    for (let k: number = 0; k < list.length; k++)
      next[halves[list[k]!]!.twin] = list[(k + list.length - 1) % list.length]!;
  }

  // Every walk the segment changes now runs through one of its halfedges.
  /** A traced walk with its smallest incidence. */
  type Traced = { start: number; walk: IAutoMovieSolidMeshIncidence.IWalk };
  const seen: Uint8Array = new Uint8Array(halves.length);
  const traced: Traced[] = [];
  for (const origin of [index, index + 1]) {
    if (seen[origin] === 1) continue;
    let start: number = origin;
    let steps: number = 0;
    for (let edge: number = next[origin]!; edge !== origin; edge = next[edge]!) {
      if (++steps > halves.length) return null;
      if (edge < start) start = edge;
    }
    const walk: IAutoMovieSolidMeshIncidence.IWalk | null = solidMeshIncidenceTrace(
      halves,
      next,
      start,
      seen,
    );
    if (walk === null) return null;
    traced.push({ start, walk });
  }
  traced.sort((x: Traced, y: Traced): number => x.start - y.start);
  const walks: IAutoMovieSolidMeshIncidence.IWalk[] = [];
  const starts: number[] = [];
  let cursor: number = 0;
  for (let k: number = 0; k < state.starts.length; k++) {
    const start: number = state.starts[k]!;
    // A walk whose smallest incidence was traced again is replaced.
    if (seen[start] === 1) continue;
    for (; cursor < traced.length && traced[cursor]!.start < start; cursor++) {
      walks.push(traced[cursor]!.walk);
      starts.push(traced[cursor]!.start);
    }
    walks.push(state.walks[k]!);
    starts.push(start);
  }
  for (; cursor < traced.length; cursor++) {
    walks.push(traced[cursor]!.walk);
    starts.push(traced[cursor]!.start);
  }
  return { halves, around, next, walks, starts };

  /** Lifted target of an existing or added incidence. */
  function end(edge: number): Readonly<AutoMovieVector2Tuple> {
    return (edge < index ? halves[edge]! : added[edge - index]!).end;
  }
}
