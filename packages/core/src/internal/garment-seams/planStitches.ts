import type {
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISewingEdge } from "./ISewingEdge";
import type { ISewingRun } from "./ISewingRun";
import type { IStitchPlan } from "./IStitchPlan";
import { divideStitchRun } from "./divideStitchRun";
import { matchStitchRuns } from "./matchStitchRuns";
import { prepareSewingRun } from "./prepareSewingRun";

/** Share of a seam within which its sides' corners meet, the source's `match_interfaces`. */
const MATCH: number = 1e-2;

/**
 * Pair the stations of a seam's two sides, from notch to notch.
 *
 * GarmentCode d449629979 (MIT): `match_interfaces` of
 * `pygarment/garmentcode/connector.py` breaks both sides at each other's corners,
 * and `BoxMesh.read_stitches` of `pygarment/meshgen/boxmeshgen.py` gives both
 * sides of a piece between them the steps of the longer one. Without a spacing
 * every vertex of either side keeps its own partner.
 */
export function planStitches(
  panels: Map<string, Map<string, ISewingEdge>>,
  seam: IAutoMovieGarmentSeam,
  errors: IAutoMovieGeometryError[],
  spacing: number = Infinity,
): IStitchPlan | null {
  const path: string = `seams[${seam.id}]`;
  function reject(reason: string): null {
    errors.push(
      ...refuseGeometry("mesh", reason, { path, value: seam }).errors,
    );
    return null;
  }
  const a: ISewingRun | null = prepareSewingRun(
    panels,
    seam.a,
    path + ".a",
    errors,
  );
  const b: ISewingRun | null = prepareSewingRun(
    panels,
    seam.b,
    path + ".b",
    errors,
  );
  if (!a || !b) return null;
  if ((seam.a[0]!.from < seam.a[0]!.to) === (seam.b[0]!.from < seam.b[0]!.to))
    return reject("Stitch runs need opposite winding");
  const la: number = a.distances.at(-1)!;
  const lb: number = b.distances.at(-1)!;
  // Only absorb accumulated binary64 roundoff in polyline lengths.
  const tolerance: number = 8 * Number.EPSILON * Math.max(la, lb) *
    (a.breaks.length + b.breaks.length);
  const spread: boolean = seam.ease === "spread";
  const ease: number = seam.ease === "spread" ? la - lb : seam.ease ?? 0;
  if (!(Math.abs(la - lb - ease) <= tolerance))
    return reject("Unmatched seam length");
  function boundaries(run: ISewingRun): number[] {
    return [...new Set([0, ...run.anchors.keys(), run.distances.at(-1)!])]
      .sort((x: number, y: number): number => x - y);
  }
  const left: number[] = boundaries(a);
  const right: number[] = boundaries(b);
  if (left.length !== right.length ||
      left.some((d: number, i: number): boolean =>
        a.anchors.get(d) !== b.anchors.get(right[i]!)))
    return reject("Missing or crossed seam notches");
  const plan: IStitchPlan = { id: seam.id, a: [], b: [], notches: [] };
  const cursors: number[] = [0, 0];
  const segments: number[] = [0, 0];
  const source: number[] = [0, 0];
  function collect(
    run: ISewingRun,
    side: number,
    start: number,
    end: number,
  ): number[] {
    const fractions: number[] = [];
    let cursor: number = cursors[side]!;
    while (cursor < run.breaks.length && run.breaks[cursor]! <= end) {
      const d: number = run.breaks[cursor++]!;
      if (d > start && d < end) fractions.push((d - start) / (end - start));
    }
    cursors[side] = cursor;
    return fractions;
  }
  function locate(
    run: ISewingRun,
    side: number,
    d: number,
  ): [ISewingEdge, number] {
    let cursor: number = source[side]!;
    while (cursor < run.breaks.length && run.breaks[cursor]! < d - tolerance)
      ++cursor;
    source[side] = cursor;
    const known: number | undefined = run.breaks[cursor];
    if (known !== undefined && Math.abs(known - d) <= tolerance)
      return run.samples.get(known)!;
    let k: number = segments[side]!;
    while (k + 1 < run.edges.length && d > run.distances[k + 1]!) ++k;
    segments[side] = k;
    const edge: ISewingEdge = run.edges[k]!;
    const span: IAutoMovieGarmentSpan = run.spans[k]!;
    const at: number = span.from + Math.sign(span.to - span.from) *
      (d - run.distances[k]!) / edge.length;
    edge.stations.set(at, -1);
    return [edge, at];
  }
  for (let i: number = 1; i < left.length; ++i) {
    const x: number = left[i - 1]!;
    const y: number = right[i - 1]!;
    const dx: number = left[i]! - x;
    const dy: number = right[i]! - y;
    if (
      !spread &&
      ((ease >= 0 && dx < dy - tolerance) || (ease <= 0 && dy < dx - tolerance))
    )
      return reject("Notch interval contradicts seam ease");
    const stitch = (s: number, t: number, anchor?: number): void => {
      plan.a.push(locate(a, 0, x + s * dx));
      plan.b.push(locate(b, 1, y + t * dy));
      plan.notches.push(a.anchors.get(anchor!) ?? null);
    };
    if (i === 1) stitch(0, 0, x);
    const pairs: [number, number][] = matchStitchRuns(
      [...collect(a, 0, x, left[i]!), 1],
      [...collect(b, 1, y, right[i]!), 1],
      spacing < Infinity ? MATCH : tolerance / Math.max(dx, dy),
    );
    let from: readonly [number, number] = [0, 0];
    for (const [k, to] of pairs.entries()) {
      const ds: number = to[0] - from[0];
      const dt: number = to[1] - from[1];
      const longest: number = Math.max(ds * dx, dt * dy);
      if (longest <= tolerance) continue;
      for (const u of divideStitchRun(0, 1, longest, spacing))
        stitch(from[0] + u * ds, from[1] + u * dt);
      stitch(...to, k === pairs.length - 1 ? left[i] : undefined);
      from = to;
    }
  }
  return plan;
}
