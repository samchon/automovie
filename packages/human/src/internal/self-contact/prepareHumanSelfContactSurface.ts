import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  IAutoMovieMeshSelfContact,
  IAutoMovieMeshSelfCrossingOptions,
} from "@automovie/interface";

import type { IHumanContactAccumulator } from "./IHumanContactAccumulator";
import type { IHumanContactFace } from "./IHumanContactFace";
import type { IHumanContactFaceEvidence } from "./IHumanContactFaceEvidence";
import type { IHumanSelfContactMeasurement } from "./IHumanSelfContactMeasurement";
import type { IHumanSelfContactPair } from "./IHumanSelfContactPair";
import type { IHumanSelfContactSurface } from "./IHumanSelfContactSurface";
import type { IHumanSelfContactSurfaceQuery } from "./IHumanSelfContactSurfaceQuery";
import type { IHumanSelfContactTopology } from "./IHumanSelfContactTopology";
import { inspectHumanContactFace } from "./inspectHumanContactFace";
import { prepareHumanSelfContactDepth } from "./prepareHumanSelfContactDepth";

/**
 * Prepare self-contact over a rest surface split into regions, measured per
 * pose.
 *
 * The engine's self crossing query is built once over the rest surface and
 * refitted per pose; it skips triangles that share a vertex or a physical
 * vertex. Each crossing and each pair of triangles facing each other within
 * `AutoMovieCoreFilmTolerance.REFINEMENT` falls to the pair of its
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
  // Validate original numbers before narrowing. A fractional index or a
  // multiple of 2^32 would otherwise silently become a different vertex.
  const original: number[] = Array.from(surface.indices);
  const representatives: Int32Array = new Int32Array(vertexCount);
  const filled: Int32Array = new Int32Array(vertexCount);
  const contact: (
    positions: ArrayLike<number>,
    options?: IAutoMovieMeshSelfCrossingOptions,
  ) => IAutoMovieMeshSelfContact = AutoMovieGeometryMeshCrossingQuery.prepareSelf(
    {
      positions: Array.from(surface.positions),
      normals: null,
      uvs: null,
      indices: original,
      skin: null,
      ...(surface.physicalVertices === undefined
        ? {}
        : { physicalVertices: surface.physicalVertices }),
    },
    (ids: readonly number[]): void => {
      // Reuse the fan cursor as a dense first-occurrence table. Zero means
      // unseen. Explicit seams and position-only welds follow one authority.
      for (let v: number = 0; v < vertexCount; ++v) {
        const id: number = ids[v]!;
        if (filled[id] === 0) filled[id] = v + 1;
        representatives[v] = filled[id]! - 1;
      }
    },
  );
  const indices: Int32Array = Int32Array.from(original);
  const triangleCount: number = indices.length / 3;
  const regions: readonly string[] = surface.regions;
  const regionCount: number = regions.length;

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
  const regionalCopies: Map<number, Map<number, number>> = new Map();
  for (let v: number = 0; v < vertexCount; ++v) {
    const first: number = representatives[v]!;
    if (first === v) continue;
    const region: number = surface.vertexRegions[v]!;
    if (surface.vertexRegions[first] === region) continue;
    let copies: Map<number, number> | undefined = regionalCopies.get(first);
    if (copies === undefined) {
      copies = new Map();
      regionalCopies.set(first, copies);
    }
    if (!copies.has(region)) copies.set(region, v);
  }
  const degrees: Int32Array = new Int32Array(vertexCount + 1);
  for (let t: number = 0; t < triangleCount; ++t)
    for (let corner: number = 0; corner < 3; ++corner) {
      const slot: number = representatives[indices[3 * t + corner]!]! + 1;
      degrees[slot] = degrees[slot]! + 1;
    }
  for (let v: number = 0; v < vertexCount; ++v)
    degrees[v + 1] = degrees[v + 1]! + degrees[v]!;
  // A corner identifies both neighbours and its incident region. The same
  // fan serves the pocket walk and the closest feature's boundary test.
  const offsets: Int32Array = degrees;
  const corners: Int32Array = new Int32Array(offsets[vertexCount]!);
  filled.set(offsets.subarray(0, vertexCount));
  for (let t: number = 0; t < triangleCount; ++t)
    for (let corner: number = 0; corner < 3; ++corner) {
      const v: number = representatives[indices[3 * t + corner]!]!;
      const at: number = filled[v]!;
      corners[at] = 3 * t + corner;
      filled[v] = at + 1;
    }

  const topology: IHumanSelfContactTopology = {
    indices,
    triangleRegions,
    vertexRegions: surface.vertexRegions,
    representatives,
    regionalCopies,
    offsets,
    corners,
    regionTriangles,
  };
  const bindDepth: ReturnType<typeof prepareHumanSelfContactDepth> =
    prepareHumanSelfContactDepth(topology);

  function measureFace(
    positions: ArrayLike<number>,
    t: number,
  ): IHumanContactFace {
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const x: number = uy * vz - uz * vy;
    const y: number = uz * vx - ux * vz;
    const z: number = ux * vy - uy * vx;
    return { x, y, z, twiceArea: Math.hypot(x, y, z) };
  }

  return {
    regions,
    indices,
    triangleRegions,
    measure: (positions: ArrayLike<number>): IHumanSelfContactMeasurement => {
      const start: number = performance.now();
      if (positions.length !== 3 * vertexCount)
        throw new Error("Self-contact needs the prepared surface's vertex count.");
      const pairs: Map<number, IHumanContactAccumulator> = new Map();
      function accumulator(t: number, o: number): IHumanContactAccumulator {
        const a: number = triangleRegions[t]!;
        const b: number = triangleRegions[o]!;
        const low: number = Math.min(a, b);
        const high: number = Math.max(a, b);
        const key: number = low * regionCount + high;
        let entry: IHumanContactAccumulator | undefined = pairs.get(key);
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
      }
      // A triangle contributes its area once per region pair, even when
      // millions of nearby pairs share the same small patch of skin.
      const found: IAutoMovieMeshSelfContact = contact(positions, {
        margin: AutoMovieCoreFilmTolerance.REFINEMENT,
        onFacing: (triangle: number, other: number): void => {
          const pair: IHumanContactAccumulator = accumulator(triangle, other);
          pair.touching.add(triangle).add(other);
          // Facing callbacks arrive in hierarchy order. Keep one canonical
          // pair, with constant storage per region pair even on dense skin.
          const prior: IHumanContactAccumulator["witness"] = pair.witness;
          if (prior === undefined || triangle < prior.triangle ||
            (triangle === prior.triangle && other < prior.other))
            pair.witness = { triangle, other, kind: "facing" };
        },
      });
      for (const crossing of found.crossings) {
        const pair: IHumanContactAccumulator = accumulator(crossing.triangle, crossing.other);
        // Core already orders crossings by the two original ordinals.
        if (pair.crossings.length === 0)
          pair.witness = {
            triangle: crossing.triangle,
            other: crossing.other,
            kind: crossing.coplanar ? "overlap" : "piercing",
          };
        // Crossings of two regions list the lower region's triangle first.
        if (triangleRegions[crossing.triangle] === pair.low)
          pair.crossings.push(crossing.triangle, crossing.other);
        else pair.crossings.push(crossing.other, crossing.triangle);
        pair.crossing.add(crossing.triangle).add(crossing.other);
        pair.touching.add(crossing.triangle).add(crossing.other);
      }
      // The areas, crossing planes and nearest features use the same posed
      // triangles. Only faces these measurements reach need a cross product.
      const faces: Map<number, IHumanContactFace> = new Map();
      function face(t: number): IHumanContactFace {
        let value: IHumanContactFace | undefined = faces.get(t);
        if (value === undefined) {
          value = measureFace(positions, t);
          faces.set(t, value);
        }
        return value;
      }
      function sum(triangles: Iterable<number>): number {
        let total: number = 0;
        for (const t of triangles) total += face(t).twiceArea;
        return total / 2;
      }
      const depthOf: ReturnType<typeof bindDepth> = bindDepth(positions, face);
      const measured: IHumanSelfContactPair[] = [...pairs.values()]
        .sort(
          (x: IHumanContactAccumulator, y: IHumanContactAccumulator): number =>
            x.low - y.low || x.high - y.high,
        )
        .map(
          (pair: IHumanContactAccumulator): IHumanSelfContactPair => {
            const triangles: number[] = [...pair.crossing].sort((
              x: number,
              y: number,
            ): number => x - y);
            return {
              regions: [regions[pair.low]!, regions[pair.high]!],
              crossings: pair.crossings.length / 2,
              crossingArea: sum(triangles),
              ...depthOf(pair.low, pair.high, pair.crossings),
              contactArea: sum([...pair.touching].sort((
                x: number,
                y: number,
              ): number => x - y)) / 2,
              triangles,
              witness: pair.witness!,
            };
          },
        );
      return {
        pairs: measured,
        milliseconds: performance.now() - start,
        inspect: (triangle: number): IHumanContactFaceEvidence =>
          inspectHumanContactFace(topology, positions, triangle),
      };
    },
  };
}
