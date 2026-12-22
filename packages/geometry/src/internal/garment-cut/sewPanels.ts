import type {
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentStitch,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { labelDisjointSet } from "../disjoint-set/labelDisjointSet";
import { planarCross } from "../planar-intersection/planarCross";
import type { ICutRun } from "./ICutRun";
import type { ICutStitch } from "./ICutStitch";
import { cutRims } from "./cutRims";
import { cutRing } from "./cutRing";
import { cutRun } from "./cutRun";
import { cutSide } from "./cutSide";
import { cutStitch } from "./cutStitch";
import { splitSharedChords } from "./splitSharedChords";
import { cutTriangles } from "./cutTriangles";

export function sewPanels(
  pieces: readonly IAutoMovieGarmentPanel[],
  seams: readonly IAutoMovieGarmentSeam[],
  overlays: readonly Pick<IAutoMovieGarmentCut.IOverlay, "runs">[],
  closures: readonly IAutoMovieGarmentClosure[],
  density: number | null,
  spacing?: number,
): { panels: IAutoMovieGarmentPanel[]; topology: IAutoMovieGarmentTopology | null } {
  const runs: Map<string, Map<string, ICutRun>> = new Map();
  for (const piece of pieces) {
    const edges: Map<string, ICutRun> = new Map();
    for (const edge of piece.edges) edges.set(edge.id, cutRun(piece, edge, spacing));
    runs.set(piece.id, edges);
  }
  const pairs: ICutStitch[] = seams.map(
    (seam: IAutoMovieGarmentSeam): ICutStitch => cutStitch(seam, runs, spacing),
  );
  // Stitches onto another panel's face hold a run as a seam does, and weld no edge.
  for (const { runs: sewn } of overlays) cutSide(sewn, runs);
  const marked: IAutoMovieGarmentPanel[] = pieces.map(
    (p: IAutoMovieGarmentPanel): IAutoMovieGarmentPanel => ({
      ...p, edges: p.edges.map((edge: IAutoMovieGarmentEdge): IAutoMovieGarmentEdge => {
        const run: ICutRun = runs.get(p.id)!.get(edge.id)!;
        return run.notches.length ? { ...edge, notches: run.notches } : edge;
      }),
    }),
  );
  if (density === null) return { panels: marked, topology: null };
  const flat: IAutoMovieVector2[] = [];
  const panels: string[] = [];
  const indices: number[] = [];
  const open: [number, number, string][] = [];
  for (const piece of runs.values()) {
    const ring: number[] = cutRing(piece, flat, panels, pairs, open, spacing);
    cutTriangles(ring, flat, panels, indices, spacing);
  }
  for (const closure of closures)
    for (const site of [closure.left, closure.right])
      if (!flat.some((p: IAutoMovieVector2, i: number): boolean =>
        panels[i] === site.panel && Math.hypot(p.x - site.point.x, p.y - site.point.y) <= 2e-12))
        throw new RangeError(`Missing material site for closure ${closure.id}`);
  const links: [number, number][] = [];
  const stitches: IAutoMovieGarmentStitch[] = [];
  const names: Set<string> = new Set();
  for (const pair of pairs) {
    if (!pair.id || names.has(pair.id)) throw new RangeError(`Repeated stitch ${pair.id}`);
    names.add(pair.id);
    const a: number[] = pair.a.map((v: { index: number }): number => v.index);
    const b: number[] = pair.b.map((v: { index: number }): number => v.index);
    for (const [i, v] of a.entries()) {
      if (v < 0 || b[i]! < 0) throw new RangeError(`A stitch crosses a dart on ${pair.id}`);
      links.push([v, b[i]!]);
    }
    stitches.push({ id: pair.id, a, b, notches: pair.notches });
  }
  const labels: readonly number[] = labelDisjointSet(flat.length, links);
  const ids: Map<number, number> = new Map();
  const particles: number[] = labels.map((label: number): number => {
    if (!ids.has(label)) ids.set(label, ids.size);
    return ids.get(label)!;
  });
  splitSharedChords({ flat, panels, indices }, particles);
  let count: number = ids.size;
  while (particles.length < flat.length) particles.push(count++);
  const masses: number[] = new Array<number>(count).fill(0);
  // Newton f895949fd4a4 newton/_src/sim/builder.py:13646-13651
  // and newton/tests/test_cloth.py:331. Distribute each material triangle's
  // mass in thirds, including all incident panels at a welded particle.
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    const share: number = density * planarCross(flat[a]!, flat[b]!, flat[c]!) / 6;
    // Own triangle mass product can overflow binary64.
    if (share <= 0 || share === Infinity) throw new RangeError("Invalid material triangle");
    for (const v of [a, b, c]) masses[particles[v]!]! += share;
  }
  return { panels: marked, topology: {
    flat, panels, particles, indices, masses, seams: stitches, rims: cutRims(open, particles),
  } };
}
