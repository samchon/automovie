import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMeshCrossingQuery,
} from "@automovie/engine";
import type {
  IAutoMovieMeshSelfContact,
  IAutoMovieMeshSelfCrossingOptions,
} from "@automovie/interface";

import type { IHumanSelfContactPair } from "./IHumanSelfContactPair";
import type { IHumanSelfContactSurface } from "./IHumanSelfContactSurface";
import type { IHumanSelfContactSurfaceQuery } from "./IHumanSelfContactSurfaceQuery";
import { prepareHumanSelfContactDepth } from "./prepareHumanSelfContactDepth";

/**
 * Prepare self-contact over a rest surface split into regions, measured per
 * pose.
 *
 * The engine's self crossing query is built once over the rest surface and
 * refitted per pose; it skips triangles that share a vertex or a physical
 * vertex. Each crossing and each pair of triangles facing each other within
 * `AutoMovieEngineFilmTolerance.REFINEMENT` falls to the pair of its
 * triangles' regions: crossings count there with the area of their distinct
 * triangles, and contact area is half the area of the distinct triangles
 * crossing or facing, one side's worth of both.
 */
export function prepareHumanSelfContactSurface(
  surface: IHumanSelfContactSurface,
): IHumanSelfContactSurfaceQuery {
  const vertexCount: number = surface.positions.length / 3;
  if (surface.vertexRegions.length !== vertexCount)
    throw new Error("Self-contact needs one region per vertex.");
  const indices: Int32Array = Int32Array.from(surface.indices);
  const triangleCount: number = indices.length / 3;
  const regionCount: number = surface.regions.length;

  // A triangle belongs to the region most of its corners hold, else its first
  // corner's.
  const triangleRegions: Int32Array = new Int32Array(triangleCount);
  for (let t: number = 0; t < triangleCount; ++t) {
    const a: number = surface.vertexRegions[indices[3 * t]!]!;
    const b: number = surface.vertexRegions[indices[3 * t + 1]!]!;
    const c: number = surface.vertexRegions[indices[3 * t + 2]!]!;
    triangleRegions[t] = a === b || a === c ? a : b === c ? b : a;
  }
  const regionSizes: Int32Array = new Int32Array(regionCount);
  for (const region of triangleRegions)
    regionSizes[region] = regionSizes[region]! + 1;
  const regionTriangles: Int32Array[] = Array.from(
    regionSizes,
    (size: number): Int32Array => new Int32Array(size),
  );
  regionSizes.fill(0);
  triangleRegions.forEach((region: number, t: number): void => {
    regionTriangles[region]![regionSizes[region]!] = t;
    regionSizes[region] = regionSizes[region]! + 1;
  });

  // Vertices sharing a physical source are one point: the first stands for
  // the rest, and the pockets flood across seams through it.
  const representatives: Int32Array = new Int32Array(vertexCount);
  const firstOfSource: Map<string, number> = new Map();
  for (let v: number = 0; v < vertexCount; ++v) {
    const id: number | null | undefined =
      surface.physicalVertices?.vertices[v];
    if (id === null || id === undefined) {
      representatives[v] = v;
      continue;
    }
    const source = surface.physicalVertices!.sources[id]!;
    const key: string = `${source.domain}\u0000${source.id}`;
    const first: number | undefined = firstOfSource.get(key);
    if (first === undefined) firstOfSource.set(key, v);
    representatives[v] = first ?? v;
  }
  const degrees: Int32Array = new Int32Array(vertexCount + 1);
  for (let t: number = 0; t < triangleCount; ++t)
    for (let corner: number = 0; corner < 3; ++corner) {
      const slot: number = representatives[indices[3 * t + corner]!]! + 1;
      degrees[slot] = degrees[slot]! + 2;
    }
  for (let v: number = 0; v < vertexCount; ++v)
    degrees[v + 1] = degrees[v + 1]! + degrees[v]!;
  const offsets: Int32Array = degrees.slice();
  const neighbours: Int32Array = new Int32Array(offsets[vertexCount]!);
  const filled: Int32Array = offsets.slice(0, vertexCount);
  for (let t: number = 0; t < triangleCount; ++t)
    for (let corner: number = 0; corner < 3; ++corner) {
      const v: number = representatives[indices[3 * t + corner]!]!;
      const at: number = filled[v]!;
      neighbours[at] = representatives[indices[3 * t + ((corner + 1) % 3)]!]!;
      neighbours[at + 1] =
        representatives[indices[3 * t + ((corner + 2) % 3)]!]!;
      filled[v] = at + 2;
    }

  const contact: (
    positions: ArrayLike<number>,
    options?: IAutoMovieMeshSelfCrossingOptions,
  ) => IAutoMovieMeshSelfContact = AutoMovieEngineMeshCrossingQuery.prepareSelf(
    {
      positions: Array.from(surface.positions),
      normals: null,
      uvs: null,
      indices: Array.from(indices),
      skin: null,
      ...(surface.physicalVertices === undefined
        ? {}
        : { physicalVertices: surface.physicalVertices }),
    },
  );
  const depthOf = prepareHumanSelfContactDepth({
    indices,
    triangleRegions,
    vertexRegions: surface.vertexRegions,
    representatives,
    offsets,
    neighbours,
    regionTriangles,
  });

  const area = (positions: ArrayLike<number>, t: number): number => {
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    return (
      Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2
    );
  };

  return {
    regions: surface.regions,
    indices,
    triangleRegions,
    measure: (positions: ArrayLike<number>) => {
      const start: number = performance.now();
      if (positions.length !== 3 * vertexCount)
        throw new Error("Self-contact needs the prepared surface's vertex count.");
      const found: IAutoMovieMeshSelfContact = contact(positions, {
        margin: AutoMovieEngineFilmTolerance.REFINEMENT,
      });
      const pairs: Map<number, IAccumulator> = new Map();
      const accumulator = (t: number, o: number): IAccumulator => {
        const a: number = triangleRegions[t]!;
        const b: number = triangleRegions[o]!;
        const low: number = Math.min(a, b);
        const high: number = Math.max(a, b);
        const key: number = low * regionCount + high;
        let entry: IAccumulator | undefined = pairs.get(key);
        if (entry === undefined) {
          entry = {
            low,
            high,
            crossings: [],
            crossing: new Set(),
            touching: new Set(),
          };
          pairs.set(key, entry);
        }
        return entry;
      };
      for (const crossing of found.crossings) {
        const pair: IAccumulator = accumulator(crossing.triangle, crossing.other);
        // Crossings of two regions list the lower region's triangle first.
        if (triangleRegions[crossing.triangle] === pair.low)
          pair.crossings.push(crossing.triangle, crossing.other);
        else pair.crossings.push(crossing.other, crossing.triangle);
        pair.crossing.add(crossing.triangle).add(crossing.other);
        pair.touching.add(crossing.triangle).add(crossing.other);
      }
      for (const facing of found.facing)
        accumulator(facing.triangle, facing.other)
          .touching.add(facing.triangle)
          .add(facing.other);
      const sum = (triangles: Iterable<number>): number => {
        let total: number = 0;
        for (const t of triangles) total += area(positions, t);
        return total;
      };
      const measured: IHumanSelfContactPair[] = [...pairs.values()]
        .sort(
          (x: IAccumulator, y: IAccumulator): number =>
            x.low - y.low || x.high - y.high,
        )
        .map(
          (pair: IAccumulator): IHumanSelfContactPair => ({
            regions: [surface.regions[pair.low]!, surface.regions[pair.high]!],
            crossings: pair.crossings.length / 2,
            crossingArea: sum(pair.crossing),
            depth: depthOf(positions, pair.low, pair.high, pair.crossings),
            contactArea: sum(pair.touching) / 2,
            triangles: [...pair.crossing].sort(
              (x: number, y: number): number => x - y,
            ),
          }),
        );
      return { pairs: measured, milliseconds: performance.now() - start };
    },
  };
}

/** One region pair's crossings and contacts, gathered over a measurement. */
interface IAccumulator {
  /** The lower region number. */
  low: number;

  /** The higher region number. */
  high: number;

  /** Flat crossing triangle pairs, the lower region's triangle first. */
  crossings: number[];

  /** The distinct crossing triangles. */
  crossing: Set<number>;

  /** The distinct crossing or facing triangles. */
  touching: Set<number>;
}
