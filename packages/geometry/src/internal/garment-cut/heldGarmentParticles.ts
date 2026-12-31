import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";
import { withinSurfaceRadius } from "../surface-tree/withinSurfaceRadius";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";

/**
 * Both ends of every held rim segment, and the band beside it on the flat cut.
 * Each particle occurs once, in first encounter order. A rim takes precedence
 * over its band and a later hold supplies the level where two bands meet.
 *
 * @reference Ericson, Real-Time Collision Detection (2005), section 5.1.2.
 *   Project each point on the segment and clamp to its finite extent.
 */
export function heldGarmentParticles(
  cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
  topology: IAutoMovieGarmentTopology,
): readonly {
  readonly particle: number;
  readonly below: number;
  readonly hold: IAutoMovieGarmentCut.IHold;
}[] {
  if (!cut.holds.length) return [];
  interface IRun {
    readonly from: IAutoMovieVector2;
    readonly end: IAutoMovieVector2;
  }
  interface ILevel {
    readonly below: number;
    readonly witness?: ReturnType<typeof exactTriangleWitness>;
  }
  interface IBand {
    readonly runs: IRun[];
    read?: (point: IAutoMovieVector2) => ILevel | null;
  }
  const rims = new Map<string, number[]>();
  const bands = new Map<string, Map<string, IBand>>();
  // Only repeated band queries need their row distances after the first pass.
  const deepest = new Map<string, number>();
  let repeated: Map<string, Map<number, ILevel | null>> | undefined;
  for (const { opening, depth } of cut.holds) {
    if (!rims.has(opening)) rims.set(opening, []);
    if (depth === undefined) continue;
    deepest.set(opening, Math.max(deepest.get(opening) ?? depth, depth));
    if (!bands.has(opening)) bands.set(opening, new Map());
    else if (!repeated?.has(opening)) (repeated ??= new Map()).set(opening, new Map());
  }
  for (const { particles, names } of topology.rims)
    for (const [i, name] of names.entries())
      rims.get(name)?.push(particles[i]!, particles[(i + 1) % particles.length]!);

  // Keep the chart order of the cut and index its vertices only for requested bands.
  const rows = new Map<string, number[]>();
  if (bands.size) {
    for (const { id, edges, openings = [] } of cut.pattern.panels) {
      for (const { opening, points } of [...edges, ...openings.flatMap(({ lips }) => lips)]) {
        const band = opening === undefined ? undefined : bands.get(opening);
        if (!band || points.length < 2) continue;
        let section = band.get(id);
        if (!section) band.set(id, section = { runs: [] });
        if (!rows.has(id)) rows.set(id, []);
        for (let i = 1; i < points.length; ++i) {
          const from = points[i - 1]!, end = points[i]!;
          section.runs.push({ from, end });
        }
      }
    }
    if (rows.size)
      for (const [i, id] of topology.panels.entries()) rows.get(id)?.push(i);
  }
  const offsets = new Map<number, readonly [number, IAutoMovieGarmentCut.IHold]>();
  const onRim = new Set<number>();
  for (const hold of cut.holds) {
    const { opening, depth } = hold;
    if (depth !== undefined) {
      const distances = repeated?.get(opening);
      for (const [id, section] of bands.get(opening)!)
        for (const i of rows.get(id)!) {
          const particle = topology.particles[i]!;
          if (onRim.has(particle)) continue;
          let level = distances?.get(i);
          if (level === undefined) {
            section.read ??= prepareBand(
              section.runs, rows.get(id)!.length, deepest.get(opening)!, distances !== undefined,
            );
            const read = section.read;


            level = read(topology.flat[i]!);
            distances?.set(i, level);
          }
          if (level && (!level.witness || (depth >= 0 && withinSurfaceRadius(level.witness, depth))))
            offsets.set(particle, [level.below, hold]);
        }
    }
    for (const particle of rims.get(opening)!) {
      onRim.add(particle);
      offsets.set(particle, [0, hold]);
    }
  }
  return Array.from(offsets, ([particle, [below, hold]]) => ({
    particle,
    below,
    hold,
  }));

  function prepareBand(
    runs: readonly IRun[],
    probes: number,
    within: number,
    repeatedDepth: boolean,
  ): (point: IAutoMovieVector2) => ILevel | null {
    // A repeated endpoint represents the closed segment. A single probe
    // visits a linear leaf instead of paying for a hierarchy partition.
    const positions = new Float64Array(6 * runs.length);
    const indices = new Uint32Array(3 * runs.length);
    for (let i = 0; i < runs.length; ++i) {
      const { from, end } = runs[i]!;
      positions[6 * i] = from.x;
      positions[6 * i + 1] = from.y;
      positions[6 * i + 3] = end.x;
      positions[6 * i + 4] = end.y;
      indices[3 * i] = 2 * i;
      indices[3 * i + 2] = 2 * i + 1;
      indices[3 * i + 1] = indices[3 * i + 2]!;
    }
    const search = prepareNearestSurfaceSearch(buildRayHierarchy(positions, indices, probes === 1));
    const query = new Float64Array(3);
    const values: number[] = [];
    const grid: bigint[] = [];
    const limits = { within };
    return ({ x, y }) => {
      query[0] = x;
      query[1] = y;
      const hit = search(query, limits);
      if (!hit) return null;
      if (!repeatedDepth) return { below: hit.distance };
      // The rounded distance can equal a smaller threshold on its wrong
      // side. Retain the rational square once for all remaining comparisons.
      const a = 6 * hit.triangle;
      return {
        below: hit.distance,
        witness: exactTriangleWitness(positions, a, a + 3, a + 3, x, y, 0, values, grid),
      };
    };
  }
}
