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
import { divideStitchRun } from "./divideStitchRun";
import { meshPanel } from "./meshPanel";
import { planStitches } from "./planStitches";
import { prepareSewingEdges } from "./prepareSewingEdges";
import { samplePanel } from "./samplePanel";
import { sewMesh } from "./sewMesh";
import { splitSharedChords } from "./splitSharedChords";
import { triangulatePanel } from "./triangulatePanel";

/**
 * @param spacing Largest distance between neighbouring outline vertices.
 *   Infinity keeps the vertices that the outlines and seams need.
 */
export function garmentSeams(
  pattern: IAutoMovieGarmentPattern,
  seams: readonly IAutoMovieGarmentSeam[],
  density: number,
  spacing: number = Infinity,
): IAutoMovieResult<IAutoMovieGarmentTopology, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  function reject(path: string, reason: string): void {
    errors.push(...refuseGeometry("mesh", reason, { path }).errors);
  }
  if (!(density > 0 &&
    Number.isFinite(density)))
    reject("density", "Invalid areal density");
  if (!(spacing > 0)) reject("spacing", "Invalid vertex spacing");
  const panels: Map<string, Map<string, ISewingEdge>> = new Map();
  if (!pattern.panels.length) reject("panels", "Missing panels");
  for (const panel of pattern.panels) {
    if (!panel.id || panels.has(panel.id) || !panel.edges.length)
      reject(`panels[${panel.id}]`, "Invalid or repeated panel");
    panels.set(panel.id, prepareSewingEdges(panel, errors, spacing < Infinity));
  }
  const ids: Set<string> = new Set();
  const plans: IStitchPlan[] = [];
  for (const seam of seams) {
    if (!seam.id || ids.has(seam.id))
      reject(`seams[${seam.id}]`, "Invalid or repeated seam");
    ids.add(seam.id);
    const plan: IStitchPlan | null = planStitches(panels, seam, errors, spacing);
    if (plan) plans.push(plan);
  }
  for (const edges of panels.values())
    for (const edge of edges.values()) {
      if (edge.source.opening !== undefined) {
        if (edge.claims.length) reject(edge.path, "Opening claimed by a seam");
        const sorted: number[] = [...edge.stations.keys()].sort((a, b) => a - b);
        for (let i: number = 1; i < sorted.length; ++i)
          for (const at of divideStitchRun(sorted[i - 1]!, sorted[i]!, edge.length, spacing))
            edge.stations.set(at, -1);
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
  const rings: Map<string, number[]> = new Map();
  const folds: IAutoMovieGarmentStitch[] = [];
  for (const panel of pattern.panels) {
    const ring: number[] | null = samplePanel(
      panel, panels.get(panel.id)!, mesh, folds, spacing,
    );
    if (ring) rings.set(panel.id, ring);
    else reject(`panels[${panel.id}]`, "Overlapping dart mouths");
  }
  if (errors.length) return { success: false, value: null, errors };
  function draw([edge, at]: [ISewingEdge, number]): number {
    return edge.stations.get(at)!;
  }
  const stitches: IAutoMovieGarmentStitch[] = [
    ...plans.map(
      (plan: IStitchPlan): IAutoMovieGarmentStitch => ({
        id: plan.id,
        a: plan.a.map(draw),
        b: plan.b.map(draw),
        notches: plan.notches,
      }),
    ),
    ...folds,
  ];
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
  for (const [id, ring] of rings)
    if (spacing < Infinity) meshPanel(mesh, id, ring, spacing, errors);
    else triangulatePanel(mesh, id, ring, particles, errors);
  if (errors.length) return { success: false, value: null, errors };
  if (spacing < Infinity) splitSharedChords(mesh, particles);
  let count: number = roots.size;
  for (let i: number = boundary; i < mesh.flat.length; ++i)
    particles.push(count++);
  return sewMesh(mesh, stitches, particles, count, density);
}
