import type {
  IAutoMovieGarmentPanel,
  IAutoMovieGeometryError,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISewingEdge } from "./ISewingEdge";
import { pointOfSewingEdge } from "./pointOfSewingEdge";
import { snapSewingStation } from "./snapSewingStation";

/**
 * Read a panel's edges with the stations that must become vertices.
 *
 * @param spaced Whether the surface sets its own vertices at a spacing.
 *   GarmentCode d449629979, `pygarment/meshgen/boxmeshgen.py`, `Edge.init_curve`
 *   and `_get_edge_in_verts`, spreads them evenly by arc length, so no sample of
 *   a curve stays one.
 */
export function prepareSewingEdges(
  panel: IAutoMovieGarmentPanel,
  errors: IAutoMovieGeometryError[],
  spaced: boolean,
): Map<string, ISewingEdge> {
  const edges: Map<string, ISewingEdge> = new Map();
  for (const [index, source] of panel.edges.entries()) {
    const path: string = `panels[${panel.id}].edges[${source.id}]`;
    function reject(reason: string): void {
      errors.push(
        ...refuseGeometry("mesh", reason, { path, value: source }).errors,
      );
    }
    const points: readonly IAutoMovieVector2[] = source.points;
    const next: IAutoMovieVector2 | undefined =
      panel.edges[(index + 1) % panel.edges.length]!.points[0];
    if (!source.id || edges.has(source.id))
      reject("Invalid or repeated edge name");
    if (source.opening === "") reject("Empty opening name");
    if (!next || points.at(-1)?.x !== next.x || points.at(-1)?.y !== next.y)
      reject("Gap between adjacent panel edges");
    const distances: number[] = [0];
    let length: number = 0;
    for (let i: number = 1; i < points.length; ++i) {
      const a: IAutoMovieVector2 = points[i - 1]!;
      const b: IAutoMovieVector2 = points[i]!;
      length += Math.hypot(b.x - a.x, b.y - a.y);
      if (!(length > distances[i - 1]! && Number.isFinite(length))) {
        reject("Invalid stitch line segment");
        break;
      }
      distances.push(length);
    }
    if (points.length < 2) reject("Missing stitch line");
    if (distances.length !== points.length || !(length > 0)) continue;
    const fractions: number[] = distances.map(
      (d: number): number => d / length,
    );
    const stations: Map<number, number> = new Map();
    for (const at of spaced && source.sampled ? [0, 1] : fractions) stations.set(at, -1);
    for (const mark of source.notches ?? []) {
      if (!mark.id || !(mark.at >= 0 && mark.at <= 1)) reject("Invalid notch");
      else stations.set(snapSewingStation(fractions, mark.at), -1);
    }
    // A loop made from a single free edge needs three distinct vertices
    // even when its endpoints become one particle after sewing.
    if (source.opening !== undefined && stations.size === 2) {
      stations.set(1 / 3, -1);
      stations.set(2 / 3, -1);
    }
    edges.set(source.id, {
      path,
      source,
      fractions,
      stations,
      length,
      claims: [],
      index,
      count: panel.edges.length,
    });
  }
  for (const dart of panel.darts ?? []) {
    const edge: ISewingEdge | undefined = edges.get(dart.edge);
    const reject = (reason: string): void => {
      errors.push(...refuseGeometry("mesh", reason, {
        path: `panels[${panel.id}].darts`, value: dart,
      }).errors);
    };
    if (!edge || !(0 <= dart.from && dart.from < dart.to && dart.to <= 1)) {
      reject("Invalid dart interval");
      continue;
    }
    const from: number = snapSewingStation(edge.fractions, dart.from);
    const to: number = snapSewingStation(edge.fractions, dart.to);
    const legs: number[] = [from, to].map((at) => {
      const p: IAutoMovieVector2 = pointOfSewingEdge(edge, at);
      return Math.hypot(dart.apex.x - p.x, dart.apex.y - p.y);
    });
    // GarmentCode d449629979, EdgeSeqFactory.dart_shape: both legs are equal.
    if (!(Math.abs(legs[0]! - legs[1]!) <= 8 * Number.EPSILON *
        (edge.length + legs[0]!) * edge.fractions.length)) {
      reject("Unequal dart legs");
      continue;
    }
    edge.stations.set(from, -1);
    edge.stations.set(to, -1);
    // A dart covers its own piece of a sewn edge.
    if (edge.source.opening === undefined) edge.claims.push([from, to]);
  }
  return edges;
}
