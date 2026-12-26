import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidClip } from "../../geometry/solid/AutoMovieGeometrySolidClip";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import * as AutoMovieGeometrySolidCycleOperations from "../../operations/AutoMovieGeometrySolidCycleOperations";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import type { ISolidClipSeamBest } from "./ISolidClipSeamBest";
import type { ISolidClipStandoff } from "./ISolidClipStandoff";
import { solidClipNearest } from "./solidClipNearest";

const solidCycleShift = AutoMovieGeometrySolidCycleOperations.solidCycleShift;

/**
 * Measure standoff from the shared chord where two faces meet.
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
  low: AutoMovieGeometrySolidClip.ISample,
  high: AutoMovieGeometrySolidClip.ISample,
): IAutoMovieResult<ISolidClipStandoff, IAutoMovieGeometryError, null> {
  const at: [number, number] = [low.host[0], low.host[1]];
  const f: IAutoMovieSolidBody.IFace = body.faces[face]!;
  const g: IAutoMovieSolidBody.IFace | undefined = body.faces[next];
  if (g === undefined)
    return { success: true, value: { ends: Infinity, seam: 0 } };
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
      const nearest: number[] = solidClipNearest(a, b, [at[0], w]);
      const distance: number = hypotBinary64(
        nearest[0]! - at[0],
        nearest[1]! - w,
      );
      if (best === null || distance < best.distance)
        best = { a, b, neighbour, distance };
    }
  if (best === null)
    return { success: true, value: { ends: Infinity, seam: 0 } };

  // The chord between the segment's two vertices, the first face's reading of its middle and the second face's.
  const { a, b, neighbour: n } = best;
  const from: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
    f.surface,
    a[0],
    a[1],
  );
  if (!from.success) return from;
  const to: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
    f.surface,
    b[0],
    b[1],
  );
  if (!to.success) return to;
  const here: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
    f.surface,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  );
  if (!here.success) return here;
  const there: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
    g.surface,
    (n.from[0] + n.to[0]) / 2,
    (n.from[1] + n.to[1]) / 2,
  );
  if (!there.success) return there;
  if (
    from.value === null ||
    to.value === null ||
    here.value === null ||
    there.value === null
  )
    return { success: true, value: { ends: Infinity, seam: 0 } };
  // Bound after the refusal, so the hoisted reader below sees a present chord.
  const chord: readonly [readonly number[], readonly number[]] = [
    from.value.p,
    to.value.p,
  ];
  /** Measure a point's distance from the chord. */
  function off(x: readonly number[]): number {
    const nearest: number[] = solidClipNearest(chord[0], chord[1], x);
    return hypotBinary64(
      nearest[0]! - x[0]!,
      nearest[1]! - x[1]!,
      nearest[2]! - x[2]!,
    );
  }
  return {
    success: true,
    value: {
      ends: Math.max(off(low.hostPoint), off(high.hostPoint)),
      seam: Math.max(off(here.value.p), off(there.value.p)),
    },
  };
}
