import type {
  IAutoMovieGarmentSpan,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISewingEdge } from "./ISewingEdge";
import type { ISewingRun } from "./ISewingRun";
import { snapSewingStation } from "./snapSewingStation";

export function prepareSewingRun(
  panels: Map<string, Map<string, ISewingEdge>>,
  spans: readonly IAutoMovieGarmentSpan[],
  path: string,
  errors: IAutoMovieGeometryError[],
): ISewingRun | null {
  const start: number = errors.length;
  const edges: ISewingEdge[] = [];
  const distances: number[] = [0];
  const samples: Map<number, [ISewingEdge, number]> = new Map();
  const anchors: Map<number, string> = new Map();
  const ids: Map<string, number> = new Map();
  if (!spans.length)
    errors.push(...refuseGeometry("mesh", "Empty seam run", { path }).errors);
  for (const [i, span] of spans.entries()) {
    function reject(reason: string): void {
      errors.push(...refuseGeometry("mesh", reason, {
        path: `${path}[${i}]`, value: span,
      }).errors);
    }
    const edge: ISewingEdge | undefined = panels.get(span.panel)?.get(
      span.edge,
    );
    if (
      !edge ||
      !(span.from >= 0 &&
      span.from <= 1 &&
      span.to >= 0 &&
      span.to <= 1)
    ) {
      reject("Unknown edge or invalid span interval");
      continue;
    }
    const from: number = snapSewingStation(edge.fractions, span.from);
    const to: number = snapSewingStation(edge.fractions, span.to);
    if (from === to) {
      reject("Collapsed span interval");
      continue;
    }
    edges[i] = edge;
    const forward: boolean = to > from;
    const previous: IAutoMovieGarmentSpan | undefined = spans[i - 1];
    const prior: ISewingEdge | undefined = edges[i - 1];
    if (previous && prior) {
      // Edges of two panels meet where another seam joins their corners. The
      // sewn surface refuses corners that no seam joins.
      const adjacent: boolean = (previous.panel !== span.panel ||
        (prior.index +
          (forward ? 1 : -1) +
          edge.count) % edge.count === edge.index) &&
        previous.to === (forward ? 1 : 0) && from === (forward ? 0 : 1);
      if (forward !== (previous.to > previous.from) ||
          (!adjacent && !(prior === edge && previous.to === span.from)))
        reject("Gap or change of direction in seam run");
    }
    const lo: number = Math.min(from, to);
    const hi: number = Math.max(from, to);
    edge.claims.push([lo, hi]);
    edge.stations.set(from, -1);
    edge.stations.set(to, -1);
    const offset: number = distances.at(-1)!;
    const length: number = edge.length;
    distances.push(offset + Math.abs(to - from) * length);
    for (const at of edge.stations.keys())
      if (at >= lo && at <= hi)
        samples.set(offset + Math.abs(at - from) * length, [edge, at]);
    for (const mark of edge.source.notches ?? []) {
      const at: number = snapSewingStation(edge.fractions, mark.at);
      if (at < lo || at > hi) continue;
      const d: number = offset + Math.abs(at - from) * length;
      if ((anchors.has(d) && anchors.get(d) !== mark.id) ||
          (ids.has(mark.id) && ids.get(mark.id) !== d))
        reject("Ambiguous notch identity");
      anchors.set(d, mark.id);
      ids.set(mark.id, d);
    }
  }
  if (!Number.isFinite(distances.at(-1)))
    errors.push(...refuseGeometry("mesh", "Unrepresentable run length", { path }).errors);
  if (errors.length !== start) return null;
  const breaks: number[] = [...samples.keys()].sort(
    (a: number, b: number): number => a - b,
  );
  return { spans, edges, distances, breaks, anchors, samples };
}
