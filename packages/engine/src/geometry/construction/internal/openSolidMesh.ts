import type {
  IAutoMovieOpenSolidMeshResult,
  IAutoMovieResult,
  IAutoMovieSolidMesh,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { AutoMovieEngineSolidMeshIncidence } from "../../AutoMovieEngineSolidMeshIncidence";
import { AutoMovieEngineSolidMeshConstraints } from "../../AutoMovieEngineSolidMeshConstraints";

/*
 * Read exposed source-domain cycles from the complete positive index plan.
 */
export function openSolidMesh(
  chart: ReadonlyMap<number, readonly [number, number]>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  constraints: readonly IAutoMovieSolidMeshConstraints.IEdge[],
  trimCount: number,
  domainCount: number,
  first: number,
  last: number,
  period?: number,
): IAutoMovieResult<IAutoMovieOpenSolidMeshResult> {
  const provenance: Map<string, IAutoMovieSolidMeshConstraints.IEdge> = new Map(
    constraints.map(
      (
        edge: IAutoMovieSolidMeshConstraints.IEdge,
      ): [string, IAutoMovieSolidMeshConstraints.IEdge] => [
        AutoMovieEngineSolidMeshConstraints.key(edge),
        edge,
      ],
    ),
  );
  const uses: Map<string, Edge> = new Map();
  const counts: Map<string, number> = new Map();
  for (const triangle of triangles)
    for (let k: number = 0; k < 3; k++) {
      const next: number = (k + 1) % 3;
      const edge: Edge = {
        a: triangle.vertices[k]!,
        b: triangle.vertices[next]!,
        turn: triangle.lifts[next]! - triangle.lifts[k]!,
        domain: false,
      };
      const identity: string = AutoMovieEngineSolidMeshConstraints.key(edge);
      const count: number = (counts.get(identity) ?? 0) + 1;
      counts.set(identity, count);
      const previous: Edge | undefined = uses.get(identity);
      if (
        count > 2 ||
        (previous !== undefined &&
          !(
            previous.a === edge.b &&
            previous.b === edge.a &&
            previous.turn === -edge.turn
          ))
      )
        return {
          success: false,
          reason: "triangle edge has nonmanifold or equally directed incidence",
        };
      if (previous === undefined) uses.set(identity, edge);
      else uses.delete(identity);
    }
  for (const entry of uses) {
    const [identity, edge]: [string, Edge] = entry;
    const source: IAutoMovieSolidMeshConstraints.IEdge | undefined =
      provenance.get(identity);
    if (source === undefined)
      return {
        success: false,
        reason: "unpaired triangle edge has no source constraint",
      };
    const trim: boolean = source.sources.some(
      (index: number): boolean => index < trimCount,
    );
    const domain: boolean = source.sources.some(
      (index: number): boolean =>
        index >= trimCount && index < trimCount + domainCount,
    );
    if (!trim && !domain)
      return {
        success: false,
        reason: "retained-grid boundary was not joined to its residual source",
      };
    edge.domain = domain && !trim;
  }
  const edges: Edge[] = [...uses.values()];
  const walks: IAutoMovieResult<IAutoMovieSolidMeshIncidence.IWalk[]> =
    AutoMovieEngineSolidMeshIncidence.walks(chart, edges, period);
  if (!walks.success) return walks;
  const claimed: Set<string> = new Set();
  const cycles: IAutoMovieSolidMesh.IOpen[] = [];
  let partial: boolean = false;
  for (const walk of walks.value) {
    const boundary: Edge[] = walk.vertices.map(
      (id: number, k: number): Edge => ({
        a: id,
        b: walk.vertices[(k + 1) % walk.vertices.length]!,
        turn: (walk.lifts[k + 1] ?? walk.winding) - walk.lifts[k]!,
        domain: false,
      }),
    );
    const selected: boolean[] = boundary.map((edge: Edge): boolean => {
      const actual: Edge | undefined = uses.get(
        AutoMovieEngineSolidMeshConstraints.key(edge),
      );
      return (
        actual !== undefined &&
        actual.a === edge.a &&
        actual.b === edge.b &&
        actual.turn === edge.turn
      );
    });
    if (!selected.some((value: boolean): boolean => value)) continue;
    if (!selected.every((value: boolean): boolean => value))
      return {
        success: false,
        reason: "exposed boundary has incompatible directed incidences",
      };
    for (const edge of boundary)
      claimed.add(AutoMovieEngineSolidMeshConstraints.key(edge));
    if (
      !boundary.some(
        (edge: Edge): boolean =>
          uses.get(AutoMovieEngineSolidMeshConstraints.key(edge))!.domain,
      )
    )
      continue;
    const points: [number, number][] = [];
    for (let k: number = 0; k < walk.vertices.length; k++) {
      const point: readonly [number, number] | undefined = chart.get(
        walk.vertices[k]!,
      );
      if (point === undefined)
        return {
          success: false,
          reason: "open boundary has no native face occurrence",
        };
      const phase: number = point[1] + walk.lifts[k]! * (period ?? 0);
      points.push([point[0], phase]);
    }
    const end: "bottom" | "top" | null =
      period === undefined
        ? null
        : points.every((point: [number, number]): boolean => point[0] === first)
          ? "bottom"
          : points.every(
                (point: [number, number]): boolean => point[0] === last,
              )
            ? "top"
            : null;
    if (
      period !== undefined &&
      (end === null || Math.abs(walk.winding) !== 1)
    ) {
      partial = true;
      continue;
    }
    cycles.push({
      vertices: [...walk.vertices],
      chart: points,
      winding: walk.winding,
      end,
    });
  }
  if (
    edges.some(
      (edge: Edge): boolean =>
        !claimed.has(AutoMovieEngineSolidMeshConstraints.key(edge)),
    )
  )
    return {
      success: false,
      reason:
        "exposed domain boundary was not claimed by one positive native walk",
    };
  return { success: true, value: { cycles, partial } };
}

/*
 * A directed boundary occurrence in an explicit native cover.
 */
interface Edge extends IAutoMovieSolidMeshConstraints.ISegment {
  /*
   * Whether this exposed edge belongs only to the sampling domain.
   */ domain: boolean;
}
