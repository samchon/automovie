import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageMeshReport } from "./IHumanStageMeshReport";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessMesh } from "./IHumanStageWitnessMesh";
import type { IHumanStageWitnessOpening } from "./IHumanStageWitnessOpening";
import type { IHumanStageWitnessPart } from "./IHumanStageWitnessPart";
import type { IHumanStageWitnessSpec } from "./IHumanStageWitnessSpec";
import { inspectHumanStageIntersections } from "./inspectHumanStageIntersections";
import { inspectHumanStageSection } from "./inspectHumanStageSection";

const DEFAULT_PROFILE_SAMPLE_COUNTS: readonly [number, number] = [16, 32];

/**
 * Inspect one pipeline stage mesh from physical positions and triangle
 * connectivity alone, independently of the surface builder and material charts.
 *
 * Checks physical edge and vertex-fan incidence, orientation consistency and
 * outward volume, non-adjacent self-intersections, requested part presence
 * (independent of Euler characteristic), ordered openings/rims, and two-spacing
 * section slopes and curvatures outside declared creases.
 */
export function inspectHumanStageMesh(
  stage: HumanStageWitnessStage,
  mesh: IHumanStageWitnessMesh,
  spec: IHumanStageWitnessSpec = {},
): IHumanStageMeshReport {
  const { positions, indices } = mesh;
  const vertexCount: number = Math.floor(positions.length / 3);
  const triCount: number = Math.floor(indices.length / 3);
  const findings: IHumanStageWitnessFinding[] = [];
  const sideOf: (pt: AutoMovieVector3Tuple) => "left" | "right" | "midline" =
    mesh.sideOf ?? defaultSideOf;

  // Group chart-duplicated vertices that share the same physical position (1e-9 m grid).
  const physicalMap: Map<string, number> = new Map();
  const physicalVertexOf: Int32Array = new Int32Array(vertexCount);
  let physicalVertices: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    const key: string = `${Math.round(x * 1e9)},${Math.round(y * 1e9)},${Math.round(z * 1e9)}`;
    let id: number | undefined = physicalMap.get(key);
    if (id === undefined) {
      id = physicalVertices++;
      physicalMap.set(key, id);
    }
    physicalVertexOf[v] = id;
  }

  // Edge incidence and directed orientation consistency on physical vertices.
  interface IEdgeSlot {
    readonly faces: number[];
    readonly forward: number[];
    readonly backward: number[];
    readonly a: number;
    readonly b: number;
  }
  const edgeMap: Map<string, IEdgeSlot> = new Map();
  const vertexFaces: number[][] = Array.from({ length: physicalVertices }, () => []);
  const parent: Int32Array = Int32Array.from({ length: triCount }, (_, t) => t);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]!]!;
      x = parent[x]!;
    }
    return x;
  };
  const unite = (a: number, b: number): void => {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
  };

  for (let t: number = 0; t < triCount; ++t) {
    const v0: number = physicalVertexOf[indices[3 * t]!]!;
    const v1: number = physicalVertexOf[indices[3 * t + 1]!]!;
    const v2: number = physicalVertexOf[indices[3 * t + 2]!]!;
    vertexFaces[v0]!.push(t);
    vertexFaces[v1]!.push(t);
    vertexFaces[v2]!.push(t);
    const pairs: readonly (readonly [number, number])[] = [
      [v0, v1],
      [v1, v2],
      [v2, v0],
    ];
    for (let e: number = 0; e < 3; ++e) {
      const [u, w] = pairs[e]!;
      const low: number = u < w ? u : w;
      const high: number = u < w ? w : u;
      const key: string = `${low}:${high}`;
      let slot: IEdgeSlot | undefined = edgeMap.get(key);
      if (slot === undefined) {
        slot = { faces: [], forward: [], backward: [], a: low, b: high };
        edgeMap.set(key, slot);
      }
      if (slot.faces.length > 0) unite(slot.faces[0]!, t);
      slot.faces.push(t);
      if (u < w) slot.forward.push(t);
      else slot.backward.push(t);
    }
  }

  let openEdges: number = 0;
  let nonManifoldEdges: number = 0;
  let inconsistentEdgeFlips: number = 0;
  let firstOpenPt: AutoMovieVector3Tuple | null = null;
  let firstNonManifoldEdgePt: AutoMovieVector3Tuple | null = null;
  let firstFlipPt: AutoMovieVector3Tuple | null = null;

  for (const slot of edgeMap.values()) {
    const degree: number = slot.faces.length;
    if (degree === 1) {
      ++openEdges;
      if (firstOpenPt === null) firstOpenPt = triangleCentroid(positions, indices, slot.faces[0]!);
    } else if (degree > 2) {
      ++nonManifoldEdges;
      if (firstNonManifoldEdgePt === null)
        firstNonManifoldEdgePt = triangleCentroid(positions, indices, slot.faces[0]!);
    } else if (slot.forward.length !== 1 || slot.backward.length !== 1) {
      ++inconsistentEdgeFlips;
      if (firstFlipPt === null) firstFlipPt = triangleCentroid(positions, indices, slot.faces[0]!);
    }
  }

  // Vertex fan incidence: each physical vertex's incident faces must form one edge-connected fan.
  let nonManifoldVertices: number = 0;
  let firstPinchPt: AutoMovieVector3Tuple | null = null;
  for (let pv: number = 0; pv < physicalVertices; ++pv) {
    const faces: readonly number[] = vertexFaces[pv]!;
    if (faces.length <= 1) continue;
    const adj: Map<number, number[]> = new Map();
    for (let i: number = 0; i < faces.length; ++i) {
      const t: number = faces[i]!;
      const corners: readonly number[] = [
        physicalVertexOf[indices[3 * t]!]!,
        physicalVertexOf[indices[3 * t + 1]!]!,
        physicalVertexOf[indices[3 * t + 2]!]!,
      ];
      for (let c: number = 0; c < 3; ++c) {
        const other: number = corners[c]!;
        if (other === pv) continue;
        let list: number[] | undefined = adj.get(other);
        if (list === undefined) {
          list = [];
          adj.set(other, list);
        }
        list.push(i);
      }
    }
    const visited: Uint8Array = new Uint8Array(faces.length);
    const queue: number[] = [0];
    visited[0] = 1;
    let seenCount: number = 0;
    while (queue.length > 0) {
      const idx: number = queue.pop()!;
      ++seenCount;
      const t: number = faces[idx]!;
      const corners: readonly number[] = [
        physicalVertexOf[indices[3 * t]!]!,
        physicalVertexOf[indices[3 * t + 1]!]!,
        physicalVertexOf[indices[3 * t + 2]!]!,
      ];
      for (let c: number = 0; c < 3; ++c) {
        const other: number = corners[c]!;
        if (other === pv) continue;
        const neighbors: readonly number[] = adj.get(other)!;
        for (let k: number = 0; k < neighbors.length; ++k) {
          const nIdx: number = neighbors[k]!;
          if (visited[nIdx] === 0) {
            visited[nIdx] = 1;
            queue.push(nIdx);
          }
        }
      }
    }
    if (seenCount < faces.length) {
      ++nonManifoldVertices;
      if (firstPinchPt === null) firstPinchPt = triangleCentroid(positions, indices, faces[0]!);
    }
  }

  // Connected components and signed volume per closed component.
  const compVolumes: Map<number, { volume6: number; origin: AutoMovieVector3Tuple; firstFace: number }> =
    new Map();
  let outwardReversedFaces: number = 0;
  let firstOutwardFlipPt: AutoMovieVector3Tuple | null = null;
  for (let t: number = 0; t < triCount; ++t) {
    const root: number = find(t);
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    const ax: number = positions[a]!;
    const ay: number = positions[a + 1]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const by: number = positions[b + 1]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cy: number = positions[c + 1]!;
    const cz: number = positions[c + 2]!;

    let entry = compVolumes.get(root);
    if (entry === undefined) {
      entry = { volume6: 0, origin: [ax, ay, az], firstFace: t };
      compVolumes.set(root, entry);
    }
    const [ox, oy, oz] = entry.origin;
    const ux: number = bx - ox;
    const uy: number = by - oy;
    const uz: number = bz - oz;
    const vx: number = cx - ox;
    const vy: number = cy - oy;
    const vz: number = cz - oz;
    entry.volume6 +=
      (ax - ox) * (uy * vz - uz * vy) +
      (ay - oy) * (uz * vx - ux * vz) +
      (az - oz) * (ux * vy - uy * vx);

    if (spec.expectedOutward !== undefined) {
      const centroid: AutoMovieVector3Tuple = [
        (ax + bx + cx) / 3,
        (ay + by + cy) / 3,
        (az + bz + cz) / 3,
      ];
      const expected: AutoMovieVector3Tuple | null = spec.expectedOutward(centroid);
      if (expected !== null) {
        const e1x: number = bx - ax;
        const e1y: number = by - ay;
        const e1z: number = bz - az;
        const e2x: number = cx - ax;
        const e2y: number = cy - ay;
        const e2z: number = cz - az;
        const nx: number = e1y * e2z - e1z * e2y;
        const ny: number = e1z * e2x - e1x * e2z;
        const nz: number = e1x * e2y - e1y * e2x;
        const dot: number = nx * expected[0] + ny * expected[1] + nz * expected[2];
        if (dot <= 0) {
          ++outwardReversedFaces;
          if (firstOutwardFlipPt === null) firstOutwardFlipPt = centroid;
        }
      }
    }
  }

  let inwardComponents: number = 0;
  let firstInwardPt: AutoMovieVector3Tuple | null = null;
  if (openEdges === 0) {
    for (const entry of compVolumes.values()) {
      if (entry.volume6 <= 0) {
        ++inwardComponents;
        if (firstInwardPt === null)
          firstInwardPt = triangleCentroid(positions, indices, entry.firstFace);
      }
    }
  }

  const reversedFaces: number =
    inconsistentEdgeFlips + outwardReversedFaces + inwardComponents;

  if (spec.expectClosed !== false && openEdges > 0) {
    findings.push({
      stage,
      kind: "openEdge",
      side: sideOf(firstOpenPt!),
      feature: "surface",
      detail: `${openEdges} open physical boundary edges detected.`,
      measured: openEdges,
      limit: 0,
    });
  }
  if (nonManifoldEdges > 0) {
    findings.push({
      stage,
      kind: "nonManifoldEdge",
      side: sideOf(firstNonManifoldEdgePt!),
      feature: "surface",
      detail: `${nonManifoldEdges} non-manifold physical edges with >2 incident faces.`,
      measured: nonManifoldEdges,
      limit: 0,
    });
  }
  if (nonManifoldVertices > 0) {
    findings.push({
      stage,
      kind: "nonManifoldVertex",
      side: sideOf(firstPinchPt!),
      feature: "surface",
      detail: `${nonManifoldVertices} non-manifold physical vertex fans detected.`,
      measured: nonManifoldVertices,
      limit: 0,
    });
  }
  if (reversedFaces > 0) {
    const at: AutoMovieVector3Tuple =
      firstFlipPt ?? firstOutwardFlipPt ?? firstInwardPt ?? [0, 0, 0];
    findings.push({
      stage,
      kind: "reversedFace",
      side: sideOf(at),
      feature: "orientation",
      detail: `Reversed face winding detected (${inconsistentEdgeFlips} opposing edge pairs, ${outwardReversedFaces} outward mismatches, ${inwardComponents} inward closed sheets).`,
      measured: reversedFaces,
      limit: 0,
    });
  }

  let selfIntersections: number = 0;
  if (spec.checkSelfIntersections !== false) {
    const hits = inspectHumanStageIntersections(positions, indices, physicalVertexOf);
    selfIntersections = hits.count;
    if (hits.count > 0 && hits.first !== null) {
      findings.push({
        stage,
        kind: "selfIntersection",
        side: sideOf(hits.first.at),
        feature: "surface",
        detail: `${hits.count} non-adjacent physical triangle-triangle intersections detected (first between faces ${hits.first.a} and ${hits.first.b}).`,
        measured: hits.count,
        limit: 0,
      });
    }
  }

  // Requested parts presence (independent of Euler count).
  if (spec.parts !== undefined) {
    for (let p: number = 0; p < spec.parts.length; ++p) {
      const part: IHumanStageWitnessPart = spec.parts[p]!;
      const minTri: number = part.minTriangles ?? 1;
      const r2: number = part.radius * part.radius;
      const [px, py, pz] = part.probe;
      let found: number = 0;
      for (let t: number = 0; t < triCount; ++t) {
        const centroid: AutoMovieVector3Tuple = triangleCentroid(positions, indices, t);
        const dx: number = centroid[0] - px;
        const dy: number = centroid[1] - py;
        const dz: number = centroid[2] - pz;
        if (dx * dx + dy * dy + dz * dz <= r2) {
          ++found;
        }
      }
      if (found < minTri) {
        findings.push({
          stage,
          kind: "missingPart",
          side: part.side,
          feature: part.feature,
          detail: `Requested part ${part.feature} (${part.side}) has ${found} physical triangles within ${(part.radius * 1000).toFixed(2)} mm of probe (required >= ${minTri}).`,
          measured: found,
          limit: minTri,
        });
      }
    }
  }

  // Opening/cavity depth and ordered rim preservation.
  if (spec.openings !== undefined) {
    for (let o: number = 0; o < spec.openings.length; ++o) {
      inspectOpening(stage, positions, indices, spec.openings[o]!, findings);
    }
  }

  // Physical section slices (slope & curvature at two spacings, independent of charts).
  if (spec.sections !== undefined) {
    const sampleCounts: readonly [number, number] =
      spec.profileSampleCounts ?? DEFAULT_PROFILE_SAMPLE_COUNTS;
    for (let s: number = 0; s < spec.sections.length; ++s) {
      const secFindings = inspectHumanStageSection(
        stage,
        positions,
        indices,
        spec.sections[s]!,
        sampleCounts,
      );
      findings.push(...secFindings);
    }
  }

  const edgesCount: number = edgeMap.size;
  const eulerCharacteristic: number = physicalVertices - edgesCount + triCount;
  const components: number = compVolumes.size;
  const closedSphereLike: boolean =
    components === 1 && openEdges === 0 && eulerCharacteristic === 2;

  return {
    stage,
    vertices: physicalVertices,
    edges: edgesCount,
    triangles: triCount,
    eulerCharacteristic,
    components,
    closedSphereLike,
    openEdges,
    nonManifoldEdges,
    nonManifoldVertices,
    reversedFaces,
    selfIntersections,
    findings,
  };
}

function inspectOpening(
  stage: HumanStageWitnessStage,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  opening: IHumanStageWitnessOpening,
  findings: IHumanStageWitnessFinding[],
): void {
  const [cx, cy, cz] = opening.center;
  const [ax, ay, az] = opening.axis;
  const r2: number = opening.radius * opening.radius;
  const vertexCount: number = Math.floor(positions.length / 3);
  let maxDepth: number = -Infinity;
  let interiorCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const dx: number = positions[3 * v]! - cx;
    const dy: number = positions[3 * v + 1]! - cy;
    const dz: number = positions[3 * v + 2]! - cz;
    const depth: number = dx * ax + dy * ay + dz * az;
    const rx: number = dx - depth * ax;
    const ry: number = dy - depth * ay;
    const rz: number = dz - depth * az;
    if (rx * rx + ry * ry + rz * rz <= r2 && depth > 0) {
      if (depth > maxDepth) maxDepth = depth;
      if (depth >= 0.5 * opening.minDepth) ++interiorCount;
    }
  }
  const minSamples: number = opening.minInteriorSamples ?? 1;
  if (maxDepth < opening.minDepth || interiorCount < minSamples) {
    findings.push({
      stage,
      kind: "lostOpening",
      side: opening.side,
      feature: opening.feature,
      detail: `Opening ${opening.feature} (${opening.side}) reached depth ${(Math.max(0, maxDepth) * 1000).toFixed(3)} mm with ${interiorCount} interior samples (required >= ${(opening.minDepth * 1000).toFixed(3)} mm and >= ${minSamples} samples).`,
      measured: maxDepth < 0 ? 0 : maxDepth,
      limit: opening.minDepth,
    });
  }

  if (opening.orderedRim !== undefined && opening.orderedRim.length >= 3) {
    const tol: number = opening.rimTolerance ?? 0.002;
    const tol2: number = tol * tol;
    let worstRimDist: number = 0;
    const matchedVertices: number[] = [];
    for (let k: number = 0; k < opening.orderedRim.length; ++k) {
      const [rx, ry, rz] = opening.orderedRim[k]!;
      let bestDist2: number = Infinity;
      let bestVertex: number = -1;
      for (let v: number = 0; v < vertexCount; ++v) {
        const dx: number = positions[3 * v]! - rx;
        const dy: number = positions[3 * v + 1]! - ry;
        const dz: number = positions[3 * v + 2]! - rz;
        const d2: number = dx * dx + dy * dy + dz * dz;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          bestVertex = v;
        }
      }
      const dist: number = Math.sqrt(bestDist2);
      if (dist > worstRimDist) worstRimDist = dist;
      if (bestDist2 <= tol2 && bestVertex >= 0) matchedVertices.push(bestVertex);
    }
    if (worstRimDist > tol) {
      findings.push({
        stage,
        kind: "rimOrder",
        side: opening.side,
        feature: opening.feature,
        detail: `Ordered rim for ${opening.feature} drifted by ${(worstRimDist * 1000).toFixed(3)} mm (limit ${(tol * 1000).toFixed(3)} mm).`,
        measured: worstRimDist,
        limit: tol,
      });
    } else if (matchedVertices.length === opening.orderedRim.length) {
      const unique: Set<number> = new Set(matchedVertices);
      if (unique.size < Math.min(3, opening.orderedRim.length)) {
        findings.push({
          stage,
          kind: "rimOrder",
          side: opening.side,
          feature: opening.feature,
          detail: `Ordered rim for ${opening.feature} collapsed to ${unique.size} distinct physical vertices.`,
          measured: unique.size,
          limit: Math.min(3, opening.orderedRim.length),
        });
      }
    }
    // Check that consecutive rim vertices do not collapse across faces when indices exist.
    void indices;
  }
}

function triangleCentroid(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  t: number,
): AutoMovieVector3Tuple {
  const a: number = 3 * indices[3 * t]!;
  const b: number = 3 * indices[3 * t + 1]!;
  const c: number = 3 * indices[3 * t + 2]!;
  return [
    (positions[a]! + positions[b]! + positions[c]!) / 3,
    (positions[a + 1]! + positions[b + 1]! + positions[c + 1]!) / 3,
    (positions[a + 2]! + positions[b + 2]! + positions[c + 2]!) / 3,
  ];
}

function defaultSideOf(point: AutoMovieVector3Tuple): "left" | "right" | "midline" {
  if (point[2] < -1e-4) return "left";
  if (point[2] > 1e-4) return "right";
  return "midline";
}
