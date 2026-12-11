import type {
  IAutoMovieSolidBody,
  IAutoMovieSolidCycle,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { AutoMovieEngineSolidClip } from "../../geometry/AutoMovieEngineSolidClip";
import { solidCycleShift } from "../solid-cycle/solidCycleShift";
import { solidDomainJet } from "../solid-trace/solidDomainJet";
import type { ISolidClipSeamBest } from "./ISolidClipSeamBest";
import { solidClipNearest } from "./solidClipNearest";

/**
 * Measure `[ends, seam]` standoffs in mm at a crossing of two faces.
 *
 * `ends` is how far the rail's two ends stand off the shared boundary
 * segment nearest the first end; `seam` is that segment's sagitta off its
 * chord, as each face reads it in its own chart (hundredths of a mm on a
 * 3 mm tube). Between the readings the rail lies on neither face. Infinite
 * where the faces share no segment.
 */
export function solidClipSeam(
  body: IAutoMovieSolidBody.IBody,
  face: number,
  next: number,
  low: AutoMovieEngineSolidClip.ISample,
  high: AutoMovieEngineSolidClip.ISample,
): [number, number] {
  const at: [number, number] = [low.host[0], low.host[1]];
  const f: IAutoMovieSolidBody.IFace = body.faces[face]!;
  const g: IAutoMovieSolidBody.IFace | undefined = body.faces[next];
  if (g === undefined) return [Infinity, 0];
  const period: number | undefined = f.surface.period;

  // The shared segment nearest the first end, in the first face's chart.
  let best: ISolidClipSeamBest | null = null;
  for (const cycle of f.cycles)
    for (let k: number = 0; k < cycle.neighbours.length; k++) {
      const neighbour: IAutoMovieSolidCycle.INeighbour = cycle.neighbours[k]!;
      if (neighbour.face !== next) continue;
      const a: [number, number] = cycle.chart[k]!;
      const raw: [number, number] =
        cycle.chart[(k + 1) % cycle.chart.length]!;
      const b: [number, number] = [
        raw[0],
        solidCycleShift(raw[1], a[1], period),
      ];
      const w: number = solidCycleShift(at[1], a[1], period);
      const distance: number = Math.hypot(
        ...solidClipNearest(a, b, [at[0], w]).map(
          (x: number, i: number): number => x - [at[0], w][i]!,
        ),
      );
      if (best === null || distance < best.distance)
        best = { a, b, neighbour, distance };
    }
  if (best === null) return [Infinity, 0];

  // The chord between the segment's two vertices, the first face's reading of its middle and the second face's.
  const { a, b, neighbour: n } = best;
  /** Read a surface point at a chart point; null outside its domain. */
  function read(
    surface: IAutoMovieSolidSurface,
    c: [number, number],
  ): [number, number, number] | null {
    const jet: IAutoMovieSolidSurface.IJet | null =
      solidDomainJet(surface, c[0], c[1]).value;
    return jet === null ? null : [jet.p[0], jet.p[1], jet.p[2]];
  }
  const p: [number, number, number] | null = read(f.surface, a);
  const q: [number, number, number] | null = read(f.surface, b);
  const here: [number, number, number] | null = read(f.surface, [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ]);
  const there: [number, number, number] | null = read(g.surface, [
    (n.from[0] + n.to[0]) / 2,
    (n.from[1] + n.to[1]) / 2,
  ]);
  if (p === null || q === null || here === null || there === null)
    return [Infinity, 0];
  // Bound after the refusal, so the hoisted reader below sees a present chord.
  const chord: readonly [readonly number[], readonly number[]] = [p, q];
  /** Measure a point's distance from the chord. */
  function off(x: readonly number[]): number {
    return Math.hypot(
      ...solidClipNearest(chord[0], chord[1], x).map(
        (y: number, i: number): number => y - x[i]!,
      ),
    );
  }
  return [
    Math.max(off(low.hostPoint), off(high.hostPoint)),
    Math.max(off(here), off(there)),
  ];
}
