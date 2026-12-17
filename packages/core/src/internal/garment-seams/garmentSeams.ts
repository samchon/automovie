import type {
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentStitch,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { ISewingEdge } from "./ISewingEdge";
import type { ISewingMesh } from "./ISewingMesh";
import type { IStitchPlan } from "./IStitchPlan";
import { planStitches } from "./planStitches";
import { prepareSewingEdges } from "./prepareSewingEdges";
import { samplePanel } from "./samplePanel";
import { sewMesh } from "./sewMesh";
import { triangulatePanel } from "./triangulatePanel";

export function garmentSeams(
  pattern: IAutoMovieGarmentPattern,
  seams: readonly IAutoMovieGarmentSeam[],
  density: number,
): IAutoMovieResult<IAutoMovieGarmentTopology, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  function reject(path: string, reason: string): void {
    errors.push(...refuseGeometry("mesh", reason, { path }).errors);
  }
  if (!(density > 0 &&
    Number.isFinite(density)))
    reject("density", "Invalid areal density");
  const panels: Map<string, Map<string, ISewingEdge>> = new Map();
  if (!pattern.panels.length) reject("panels", "Missing panels");
  for (const panel of pattern.panels) {
    if (!panel.id || panels.has(panel.id) || !panel.edges.length)
      reject(`panels[${panel.id}]`, "Invalid or repeated panel");
    panels.set(panel.id, prepareSewingEdges(panel, errors));
  }
  const ids: Set<string> = new Set();
  const plans: IStitchPlan[] = [];
  for (const seam of seams) {
    if (!seam.id || ids.has(seam.id))
      reject(`seams[${seam.id}]`, "Invalid or repeated seam");
    ids.add(seam.id);
    const plan: IStitchPlan | null = planStitches(panels, seam, errors);
    if (plan) plans.push(plan);
  }
  for (const edges of panels.values())
    for (const edge of edges.values()) {
      if (edge.source.opening !== undefined) {
        if (edge.claims.length) reject(edge.path, "Opening claimed by a seam");
        continue;
      }
      let end: number = 0;
      for (const [lo, hi] of edge.claims.sort(([a], [b]): number => a - b)) {
        if (lo !== end)
          reject(edge.path, lo < end ? "Duplicate seam ownership" : "Gap in seam coverage");
        end = Math.max(end, hi);
      }
      if (end !== 1) reject(edge.path, "Incomplete seam coverage");
    }
  if (errors.length) return { success: false, value: null, errors };
  const mesh: ISewingMesh = {
    flat: [],
    panels: [],
    openings: new Map(),
    indices: [],
  };
  const charts: Map<string, number[][]> = new Map();
  for (const panel of pattern.panels) {
    const pieces: number[][] = samplePanel(panel, panels.get(panel.id)!, mesh);
    if (!pieces.length)
      reject(`panels[${panel.id}]`, "Overlapping dart mouths");
    charts.set(panel.id, pieces);
  }
  if (errors.length) return { success: false, value: null, errors };
  function draw([edge, at]: [ISewingEdge, number]): number {
    return edge.stations.get(at)!;
  }
  const stitches: IAutoMovieGarmentStitch[] = plans.map(
    (plan: IStitchPlan): IAutoMovieGarmentStitch => ({
      id: plan.id,
      a: plan.a.map(draw),
      b: plan.b.map(draw),
      notches: plan.notches,
    }),
  );
  const parent: number[] = createDisjointSet(mesh.flat.length);
  for (const seam of stitches)
    for (const [i, a] of seam.a.entries())
      joinDisjointSet(parent, a, seam.b[i]!);
  const roots: Map<number, number> = new Map();
  const particles: number[] = parent.map((_: number, i: number): number => {
    const root: number = findDisjointSet(parent, i);
    if (!roots.has(root)) roots.set(root, roots.size);
    return roots.get(root)!;
  });
  const boundary: number = particles.length;
  for (const [id, pieces] of charts)
    for (const piece of pieces)
      triangulatePanel(mesh, id, piece, particles, errors);
  if (errors.length) return { success: false, value: null, errors };
  let count: number = roots.size;
  for (let i: number = boundary; i < mesh.flat.length; ++i)
    particles.push(count++);
  return sewMesh(mesh, stitches, particles, count, density);
}
