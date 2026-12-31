import type {
  IAutoMovieGarmentControl,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import { createMeshEdgeKey } from "../mesh-topology/physicalMeshPartition/createMeshEdgeKey";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";

type Edge = [number, number];

/**
 * Find where each particle of one mesh of a garment lies on another mesh of the same cut.
 *
 * A vertex inside a piece lies in a face of the other mesh, by its place in the flat
 * chart. A vertex on the outline keeps to the other outline, so a hem stays on the hem
 * and the two sides of a seam stay on the seam. The copies of a sewn particle share its
 * place evenly.
 *
 * Keep the nearest point if resampling a curved edge moved the chart boundary.
 */
export function placeGarmentParticles(
  full: IAutoMovieGarmentTopology,
  coarse: IAutoMovieGarmentTopology,
): Pick<IAutoMovieGarmentControl, "shown" | "taken"> {
  const source: Edge[] = outline(full);
  const target: Edge[] = outline(coarse);
  return {
    shown: transfer(full, coarse, source, target),
    taken: transfer(coarse, full, target, source),
  };
}

/** Each outline supplies source membership in one direction and candidate sides in the other. */
function transfer(
  from: IAutoMovieGarmentTopology,
  onto: IAutoMovieGarmentTopology,
  source: readonly Edge[],
  targetSides: readonly Edge[],
): IAutoMovieGarmentControl.IPlace[] {
  // A panel may have no interior probes at all. Keep separate plans for
  // interiors and hems so a side never jumps to an adjacent face.
  const edging = new Uint8Array(from.flat.length);
  for (const [a, b] of source) {
    edging[b] = 1;
    edging[a] = 1;
  }
  const faces = new Map<string, IPanelSearch>();
  const sides = new Map<string, IPanelSearch>();
  const copies = new Uint32Array(from.masses.length);
  for (let i = 0; i < from.flat.length; ++i) {
    ++copies[from.particles[i]!]!;
    const plans = edging[i] ? sides : faces;
    const id = from.panels[i]!;
    const plan = plans.get(id);
    if (plan) ++plan.probes;
    else plans.set(id, { probes: 1, indices: [] });
  }
  if (faces.size)
    for (let i = 0; i < onto.indices.length; i += 3) {
      const a = onto.indices[i]!;
      faces.get(onto.panels[a]!)?.indices.push(a, onto.indices[i + 1]!, onto.indices[i + 2]!);
    }
  // A triangle with two equal endpoints is the closed segment. The surface
  // reader handles this degeneracy and breaks exact ties by source ordinal.
  for (const [a, b] of targetSides) sides.get(onto.panels[a]!)?.indices.push(a, b, b);

  const positions = new Float64Array(3 * onto.flat.length);
  for (let i = 0; i < onto.flat.length; ++i) {
    const point = onto.flat[i]!;
    positions[3 * i] = point.x;
    positions[3 * i + 1] = point.y;
  }
  const probe = new Float64Array(3);
  const shares: Map<number, number>[] = from.masses.map(() => new Map());
  for (let i = 0; i < from.flat.length; ++i) {
    const id = from.panels[i]!;
    const plan = (edging[i] ? sides : faces).get(id)!;
    const { indices } = plan;
    plan.search ??= prepareNearestSurfaceSearch(
      buildRayHierarchy(positions, indices, plan.probes === 1),
    );
    const search = plan.search;


    const point = from.flat[i]!;
    probe[0] = point.x;
    probe[1] = point.y;
    const hit = search(probe);
    if (!hit) throw new RangeError(`Panel "${id}" has no matching cloth at the new spacing.`);
    const particle = from.particles[i]!;
    const row = shares[particle]!;
    for (let j = 0; j < 3; ++j) {
      const weight = hit.weights[j]!;
      if (weight <= 0) continue;
      const corner = indices[3 * hit.triangle + j]!;
      const target = onto.particles[corner]!;
      row.set(target, (row.get(target) ?? 0) + weight / copies[particle]!);
    }
  }
  return shares.map((row) => ({
    particles: [...row.keys()],
    weights: [...row.values()],
  }));
}

interface IPanelSearch {
  probes: number;
  readonly indices: number[];
  search?: ReturnType<typeof prepareNearestSurfaceSearch>;
}

/** Sides of the flat pieces that belong to one face, as draw vertices. */
function outline(
  { indices, flat }: IAutoMovieGarmentTopology,
): [number, number][] {
  const key = createMeshEdgeKey(flat.length);
  const sides: Map<number | string, Edge> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    if (!sides.delete(key(b, a)))
      sides.set(key(a, b), [a, b]);
  }
  return [...sides.values()];
}
