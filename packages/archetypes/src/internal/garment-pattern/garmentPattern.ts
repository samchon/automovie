import { AutoMovieCorePlanarGeometry as Planar } from "@automovie/core";
import type {
  IAutoMovieGarmentDart,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPattern,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypePattern as Pattern } from "../../garment/AutoMovieArchetypePattern";
import { garmentAllowance } from "./garmentAllowance";
import { garmentPatternError } from "./garmentPatternError";

/** Validate the directed stitch loop before deriving its offset. */
export function garmentPattern(
  pattern: IAutoMovieGarmentPattern,
): IAutoMovieResult<Pattern.ILayout, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  const cuts: Pattern.ICut[] = [];
  const ids: Set<string> = new Set();
  if (!pattern.panels.length)
    errors.push(garmentPatternError("panels", [], "at least one panel"));
  for (const panel of pattern.panels) {
    const { id, edges, grain } = panel;
    const begin: number = errors.length;
    function fail(field: string, value: unknown, expected: string): void {
      errors.push(
        garmentPatternError("panels[" + id + "]." + field, value, expected),
      );
    }
    if (!id.trim() || ids.has(id)) fail("id", id, "a unique panel name");
    ids.add(id);
    const norm: number = Math.hypot(grain.x, grain.y);
    if (!(norm > 0 &&
      Number.isFinite(norm)))
      fail("grain", grain, "a finite warp direction");
    const loop: IAutoMovieVector2[] = [];
    const widths: number[] = [];
    const lengths: Map<string, number> = new Map();
    let connected: boolean = true;
    for (const [i, edge] of edges.entries()) {
      const { points, allowance } = edge;
      const path: string = "edges[" + edge.id + "]";
      if (!edge.id.trim() || lengths.has(edge.id))
        fail(path, edge.id, "a unique edge name");
      if (edge.opening !== undefined && !edge.opening.trim())
        fail(path + ".opening", edge.opening, "a named opening");
      if (!(allowance >= 0 &&
        Number.isFinite(allowance)))
        fail(path + ".allowance", allowance, "a finite nonnegative offset");
      const marks: Set<string> = new Set();
      for (const mark of edge.notches ?? []) {
        if (
          !mark.id.trim() ||
          marks.has(mark.id) ||
          !(mark.at >= 0 &&
          mark.at <= 1)
        )
          fail(path + ".notches", mark, "a unique mark along this edge");
        marks.add(mark.id);
      }
      const next: IAutoMovieGarmentEdge = edges[(i + 1) % edges.length]!;
      const last: IAutoMovieVector2 | undefined = points.at(-1);
      if (
        points.length < 2 ||
        last?.x !== next.points[0]?.x ||
        last?.y !== next.points[0]?.y
      ) {
        fail(path + ".points", points, "a run ending at the next start");
        connected = false;
      }
      let length: number = 0;
      for (let j: number = 1; j < points.length; ++j) {
        const a: IAutoMovieVector2 = points[j - 1]!;
        const b: IAutoMovieVector2 = points[j]!;
        const distance: number = Math.hypot(b.x - a.x, b.y - a.y);
        length += distance;
        if (!(distance > 0 && Number.isFinite(length))) {
          fail(path + ".points[" + j + "]", b, "a finite nonzero segment");
          connected = false;
        }
        loop.push(a);
        widths.push(allowance);
      }
      lengths.set(edge.id, length);
    }
    function area(points: readonly IAutoMovieVector2[]): number {
      let sum: number = 0;
      const p: IAutoMovieVector2 = points[0]!;
      for (let i: number = 2; i < points.length; ++i) {
        const a: IAutoMovieVector2 = points[i - 1]!;
        const b: IAutoMovieVector2 = points[i]!;
        sum += (a.x - p.x) * (b.y - p.y) - (a.y - p.y) * (b.x - p.x);
      }
      return sum / 2;
    }
    const grossArea: number = area(loop);
    if (
      connected &&
      (!(grossArea > 0 &&
      Number.isFinite(grossArea)) ||
      !Planar.polygonIsSimple(loop))
    ) {
      fail("edges", edges, "a simple counterclockwise stitch loop");
      connected = false;
    }
    const folds: IAutoMovieGarmentDart[] = [];
    let intake: number = 0;
    for (const dart of panel.darts ?? []) {
      const { edge, from, to, apex } = dart;
      const length: number | undefined = lengths.get(edge);
      if (length === undefined || !(from >= 0 && from < to && to <= 1) ||
          folds.some((d: IAutoMovieGarmentDart): boolean => d.edge === edge && d.from < to && from < d.to))
        fail("darts", dart, "a disjoint increasing interval on an existing edge");
      else {
        folds.push(dart);
        intake += (to - from) * length;
      }
      if (!Number.isFinite(apex.x) || !Number.isFinite(apex.y) || (connected &&
          (!Planar.pointInPolygon(apex, loop) || loop.some((
            a: IAutoMovieVector2,
            i: number,
          ): boolean =>
            Planar.pointOnSegment(apex, a, loop[(i + 1) % loop.length]!)))))
        fail("darts.apex", apex, "a point strictly inside the panel");
    }
    if (errors.length !== begin) continue;
    const points: readonly IAutoMovieVector2[] | null = garmentAllowance(
      loop,
      widths,
    );
    const cutArea: number = points === loop
      ? grossArea
      : points
        ? area(points)
        : NaN;
    if (!points || !Number.isFinite(cutArea) || !(cutArea >= grossArea))
      fail("allowance", widths, "an outward offset without a collapsed or crossing run");
    else cuts.push({ id, points, grossArea, cutArea, intake });
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: { pattern, cuts } };
}
