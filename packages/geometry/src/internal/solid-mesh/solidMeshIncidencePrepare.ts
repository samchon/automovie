import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISolidMeshIncidenceHalfedge } from "./ISolidMeshIncidenceHalfedge";
import type { ISolidMeshIncidenceState } from "./ISolidMeshIncidenceState";
import { solidMeshIncidenceOrder } from "./solidMeshIncidenceOrder";
import { solidMeshIncidenceTrace } from "./solidMeshIncidenceTrace";

/**
 * Read the halfedges and boundary walks of a split constraint graph.
 *
 * Each incidence continues with the outgoing incidence clockwise before its
 * twin at its target, which walks the boundary on its left (doubly connected
 * edge list; de Berg et al., Computational Geometry: Algorithms and
 * Applications, 3rd ed., 2008, section 2.2).
 */
export function solidMeshIncidencePrepare(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  segments: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  period?: number,
): IAutoMovieResult<ISolidMeshIncidenceState, IAutoMovieGeometryError, null> {
  if (period !== undefined && period <= 0)
    return refuseGeometry("mesh", "incidence period must be positive");
  for (const entry of vertices) {
    const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
    if (id < 0 || point.length !== 2)
      return refuseGeometry("mesh", "incidence needs original nonnegative IDs and chart coordinates");
  }
  const halves: ISolidMeshIncidenceHalfedge[] = [];
  const around: Map<number, number[]> = new Map();
  for (const segment of segments) {
    const a: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      segment.a,
    );
    const b: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      segment.b,
    );
    if (
      a === undefined ||
      b === undefined ||
      (period === undefined && segment.turn !== 0)
    )
      return refuseGeometry("mesh", "incidence needs original endpoints and valid turns");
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
      return refuseGeometry("mesh", "incidence has an unrepresentable lifted direction");
    const index: number = halves.length;
    halves.push(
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
    );
    const first: number[] = around.get(segment.a) ?? [];
    first.push(index);
    around.set(segment.a, first);
    const second: number[] = around.get(segment.b) ?? [];
    second.push(index + 1);
    around.set(segment.b, second);
  }
  const positions: Map<number, number> = new Map();
  for (const entry of around) {
    const [vertex, outgoing]: [number, number[]] = entry;
    const origin: Readonly<AutoMovieVector2Tuple> = vertices.get(vertex)!;
    outgoing.sort(
      (a: number, b: number): number =>
        solidMeshIncidenceOrder(origin, halves[a]!.end, halves[b]!.end) || a - b,
    );
    for (let k: number = 0; k < outgoing.length; k++) {
      if (
        k > 0 &&
        solidMeshIncidenceOrder(
          origin,
          halves[outgoing[k - 1]!]!.end,
          halves[outgoing[k]!]!.end,
        ) === 0
      )
        return refuseGeometry("mesh", `vertex ${vertex} has overlapping outgoing directions; constraints must be split first`);
      positions.set(outgoing[k]!, k);
    }
  }
  const next: number[] = halves.map((
    edge: ISolidMeshIncidenceHalfedge,
  ): number => {
    const outgoing: number[] = around.get(edge.to)!;
    return outgoing[
      (positions.get(edge.twin)! + outgoing.length - 1) % outgoing.length
    ]!;
  });
  const seen: Uint8Array = new Uint8Array(halves.length);
  const walks: IAutoMovieSolidMeshIncidence.IWalk[] = [];
  const starts: number[] = [];
  for (let first: number = 0; first < halves.length; first++) {
    if (seen[first] === 1) continue;
    const walk: IAutoMovieSolidMeshIncidence.IWalk | null =
      solidMeshIncidenceTrace(halves, next, first, seen);
    if (walk === null)
      return refuseGeometry("mesh", "boundary incidences do not form disjoint successor cycles");
    walks.push(walk);
    starts.push(first);
  }
  return { success: true, value: { halves, around, next, walks, starts } };
}
