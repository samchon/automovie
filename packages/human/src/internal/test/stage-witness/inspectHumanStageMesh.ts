import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageMeshReport } from "./IHumanStageMeshReport";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessMesh } from "./IHumanStageWitnessMesh";
import type { IHumanStageWitnessPart } from "./IHumanStageWitnessPart";
import type { IHumanStageWitnessSpec } from "./IHumanStageWitnessSpec";
import { inspectHumanStageIntersections } from "./inspectHumanStageIntersections";
import { inspectHumanStageOpening } from "./inspectHumanStageOpening";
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
  if (positions.length % 3 || indices.length % 3)
    throw new RangeError("A stage needs complete points and triangles.");
  const referencedRows = new Uint8Array(vertexCount);
  for (let i = 0; i < indices.length; ++i) {
    const v = indices[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount)
      throw new RangeError(`Triangle ${Math.floor(i / 3)} uses missing row ${v}.`);
    if (referencedRows[v]) continue;
    if (!Number.isFinite(positions[3 * v]) || !Number.isFinite(positions[3 * v + 1]) ||
      !Number.isFinite(positions[3 * v + 2]))
      throw new RangeError(`Triangle ${Math.floor(i / 3)} uses non-finite row ${v}.`);
    referencedRows[v] = 1;
  }
  const findings: IHumanStageWitnessFinding[] = [];
  const sideOf: (pt: AutoMovieVector3Tuple) => "left" | "right" | "midline" =
    mesh.sideOf ?? defaultSideOf;

  // Only an explicit correspondence identifies copies of the same physical
  // row. Equal positions alone are also possible at a closed fissure.
  const physicalVertexOf: Int32Array = new Int32Array(vertexCount);
  const physicalPositions: AutoMovieVector3Tuple[] = [];
  let physicalVertices: number = 0;
  let split = -1;
  if (mesh.physicalVertices !== undefined) {
    if (mesh.physicalVertices.length !== vertexCount)
      throw new RangeError("Every chart vertex needs its physical row.");
    const idMap: Map<number, number> = new Map();
    let worst = 0;
    for (let v: number = 0; v < vertexCount; ++v) {
      if (!referencedRows[v]) {
        // Crossing queries still need a valid source row for unused points.
        // Keep each one outside the correspondence of the observed skin.
        physicalVertexOf[v] = physicalVertices++;
        physicalPositions.push([positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]);
        continue;
      }
      const rawId: number = mesh.physicalVertices[v]!;
      if (!Number.isSafeInteger(rawId) || rawId < 0)
        throw new RangeError(`Missing physical identity at row ${v}.`);
      let id: number | undefined = idMap.get(rawId);
      if (id === undefined) {
        id = physicalVertices++;
        idMap.set(rawId, id);
        physicalPositions.push([
          positions[3 * v]!,
          positions[3 * v + 1]!,
          positions[3 * v + 2]!,
        ]);
      } else {
        const [x, y, z] = physicalPositions[id]!;
        const distance = Math.hypot(
          positions[3 * v]! - x, positions[3 * v + 1]! - y, positions[3 * v + 2]! - z,
        );
        if (distance > worst) {
          worst = distance;
          split = v;
        }
      }
      physicalVertexOf[v] = id;
    }
    if (split >= 0) findings.push({
      stage, kind: "stageDrift", side: sideOf(physicalPositions[physicalVertexOf[split]!]!),
      feature: "chart copies", measured: worst, limit: 0,
      detail: `Chart row ${split} is ${worst} m from another copy of physical row ${mesh.physicalVertices[split]}.`,
    });
  } else {
    physicalVertices = vertexCount;
    for (let v: number = 0; v < vertexCount; ++v) {
      physicalVertexOf[v] = v;
      physicalPositions.push([positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]);
    }
  }

  // Each chart copy must independently keep its prescribed physical point.
  let outside: IHumanStageMeshReport["outside"];
  if (spec.outside) {
    const { feature, points, tolerance } = spec.outside;
    const seen = new Set<number>();
    for (let v = 0; v < vertexCount; ++v) {
      if (!referencedRows[v]) continue;
      const row = mesh.physicalVertices?.[v] ?? v;
      const expected = points.get(row);
      if (!expected) continue;
      seen.add(row);
      const distance = Math.hypot(
        positions[3 * v]! - expected[0], positions[3 * v + 1]! - expected[1], positions[3 * v + 2]! - expected[2],
      );
      if (!outside || distance > outside.distance) outside = { row, distance };
    }
    if (seen.size < points.size) for (const [row, point] of points) {
      if (seen.has(row)) continue;
      findings.push({
        stage, feature, kind: "missingRow", side: sideOf(point), measured: points.size - seen.size, limit: 0,
        detail: `Missing physical row ${row} outside the edited band of ${feature}.`,
      });
      break;
    }
    if (outside && outside.distance > tolerance) findings.push({
      stage, feature, kind: "stageDrift", side: sideOf(points.get(outside.row)!),
      measured: outside.distance, limit: tolerance,
      detail: `Physical row ${outside.row} outside the edited band of ${feature} moved ${outside.distance} m.`,
    });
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
  const triangles = new Set<string>();
  let duplicates = 0;
  let firstDuplicate = -1;
  let degenerate = 0;
  let firstDegenerate = -1;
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
    const lo = Math.min(v0, v1, v2);
    const hi = Math.max(v0, v1, v2);
    const key = `${lo}:${v0 + v1 + v2 - lo - hi}:${hi}`;
    if (triangles.has(key)) {
      if (duplicates++ === 0) firstDuplicate = t;
    } else triangles.add(key);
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
  let firstOutwardFace = -1;
  const normals = stage === "sealedTrimmed" ? mesh.normals : undefined;
  const area = normals && new Float64Array(3 * physicalVertices);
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
    const e1x: number = bx - ax;
    const e1y: number = by - ay;
    const e1z: number = bz - az;
    const e2x: number = cx - ax;
    const e2y: number = cy - ay;
    const e2z: number = cz - az;
    const nx: number = e1y * e2z - e1z * e2y;
    const ny: number = e1z * e2x - e1x * e2z;
    const nz: number = e1x * e2y - e1y * e2x;
    if (nx === 0 && ny === 0 && nz === 0) {
      if (degenerate++ === 0) firstDegenerate = t;
    }
    if (area) {
      // Reconstruct the full fan even if each display owner took a copy.
      for (let i = 3 * t; i < 3 * t + 3; ++i) {
        const offset = 3 * physicalVertexOf[indices[i]!]!;
        area[offset]! += nx;
        area[offset + 1]! += ny;
        area[offset + 2]! += nz;
      }
    }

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
      const expected: AutoMovieVector3Tuple | null = spec.expectedOutward(centroid, t);
      if (expected !== null) {
        const dot: number = nx * expected[0] + ny * expected[1] + nz * expected[2];
        if (dot <= 0) {
          ++outwardReversedFaces;
          if (firstOutwardFlipPt === null) {
            firstOutwardFlipPt = centroid;
            firstOutwardFace = t;
          }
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
      detail: `Reversed face winding detected (${inconsistentEdgeFlips} opposing edge pairs, ${outwardReversedFaces} outward mismatches, ${inwardComponents} inward closed sheets).` +
        (firstOutwardFace < 0 ? "" : ` First outward mismatch at face ${firstOutwardFace}.`),
      measured: reversedFaces,
      limit: 0,
    });
  }

  for (const [kind, count, first] of [
    ["duplicateFace", duplicates, firstDuplicate],
    ["degenerateFace", degenerate, firstDegenerate],
  ] as const) {
    if (count === 0) continue;
    findings.push({
      stage, kind, side: sideOf(triangleCentroid(positions, indices, first)),
      feature: "surface", measured: count, limit: 0,
      detail: `${count} ${kind === "duplicateFace" ? "repeated" : "zero-area"} triangles, first at face ${first}.`,
    });
  }
  if (area && normals) {
    let invalid = 0;
    let first = -1;
    // The same sum is normalized by a three-component norm and division.
    // Allow rounding of the norm and quotient in binary64, component by component.
    const roundoff = 8 * Number.EPSILON;
    for (let v = 0; v < vertexCount; ++v) {
      if (!referencedRows[v]) continue;
      const offset = 3 * physicalVertexOf[v]!;
      const length = Math.hypot(area[offset]!, area[offset + 1]!, area[offset + 2]!);
      for (let k = 0; k < 3; ++k) {
        const delta = normals[3 * v + k]! - area[offset + k]! / length;
        if (Math.abs(delta) <= roundoff) continue;
        if (invalid++ === 0) first = v;
        break;
      }
    }
    if (invalid || normals.length !== positions.length) findings.push({
      stage, kind: "invalidNormal", feature: "sealed skin",
      side: first < 0 ? "midline" : sideOf(physicalPositions[physicalVertexOf[first]!]!),
      measured: invalid || Math.abs(normals.length - positions.length) / 3, limit: 0,
      detail: first < 0 ? "Different numbers of normal and position components." :
        `${invalid} normals disagree with their physical fans, first at row ${first}.`,
    });
  }
  let selfIntersections: number = 0;
  if (spec.checkSelfIntersections !== false) {
    // Retain the claimed topology above. A separated copy cannot share
    // a crossing exclusion with the original, even on the same chart.
    let crossingRows = physicalVertexOf;
    if (split >= 0) {
      const seen = new Map<string, number>();
      crossingRows = physicalVertexOf.map((id, v) => {
        const key = `${id}:${positions[3 * v]},${positions[3 * v + 1]},${positions[3 * v + 2]}`;
        const row = seen.get(key) ?? seen.size;
        seen.set(key, row);
        return row;
      });
    }
    const hits = inspectHumanStageIntersections(positions, indices, crossingRows);
    selfIntersections = hits.length;
    const first = hits[0];
    if (first !== undefined) {
      findings.push({
        stage,
        kind: "selfIntersection",
        side: sideOf(triangleCentroid(positions, indices, first.triangle)),
        feature: "surface",
        detail: `${hits.length} non-adjacent physical triangle intersections, first ${first.coplanar ? "overlap" : "piercing"} between faces ${first.triangle} and ${first.other}.`,
        measured: hits.length,
        limit: 0,
      });
    }
  }

  // Follow the physical edges. A vertex set alone cannot distinguish a
  // permutation or a chord that skips an intervening refined sample.
  const openBoundaries: ReadonlySet<string> | undefined =
    mesh.openBoundaries === undefined
      ? undefined
      : mesh.openBoundaries instanceof Set
        ? mesh.openBoundaries
        : new Set(mesh.openBoundaries);
  for (const { name, side, closed, shared } of spec.boundaries ?? []) {
    const rows = mesh.boundaries?.[name];
    const needed = closed ? 3 : 2;
    if (!rows || rows.length < needed) {
      findings.push({
        stage, side, kind: "missingRow", feature: name,
        detail: `Boundary ${name} needs at least ${needed} rows.`,
        measured: rows?.length ?? 0, limit: needed,
      });
      continue;
    }
    if (openBoundaries && openBoundaries.has(name) === closed)
      findings.push({
        stage, side, kind: "rimOrder", feature: name,
        detail: `Boundary ${name} should be ${closed ? "closed" : "open"} at this stage.`,
        measured: Number(!closed), limit: Number(closed),
      });
    const seen = new Set<number>();
    for (let i = 0; i < rows.length; ++i) {
      const row = physicalVertexOf[rows[i]!]!;
      const next = physicalVertexOf[rows[(i + 1) % rows.length]!]!;
      const edge = edgeMap.get(`${Math.min(row, next)}:${Math.max(row, next)}`);
      const hasNext = closed || i + 1 < rows.length;
      if (row === undefined || !referencedRows[rows[i]!] || seen.has(row) || (hasNext && !edge)) {
        findings.push({
          stage, side, kind: "rimOrder", feature: name, measured: i, limit: rows.length,
          detail: `Boundary ${name} leaves its physical path at sample ${i} (${row} to ${next}).`,
        });
        break;
      }
      if (shared && hasNext && edge && (edge.forward.length !== 1 || edge.backward.length !== 1)) {
        findings.push({
          stage, side, kind: "rimOrder", feature: name, measured: i, limit: rows.length,
          detail: `Shared rail ${name} at sample ${i} (${rows[i]} to ${rows[(i + 1) % rows.length]}) ` +
            `needs one face in each direction. Found faces ${edge.faces.join(", ")}.`,
        });
        break;
      }
      seen.add(row);
    }
  }

  // Requested parts presence (independent of Euler count, with optional owner & side scoping).
  if (spec.parts !== undefined) {
    for (let p: number = 0; p < spec.parts.length; ++p) {
      const part: IHumanStageWitnessPart = spec.parts[p]!;
      const minTri: number = part.minTriangles ?? 1;
      const r2: number = part.radius * part.radius;
      const [px, py, pz] = part.probe;
      const filterOwner: boolean =
        part.owner !== undefined &&
        mesh.owners !== undefined &&
        mesh.parts !== undefined;
      const requiredOwnerIdx: number = filterOwner
        ? mesh.parts!.indexOf(part.owner!)
        : -1;
      let found: number = 0;
      if (!filterOwner || requiredOwnerIdx >= 0) {
        for (let t: number = 0; t < triCount; ++t) {
          if (filterOwner) {
            const i0: number = indices[3 * t]!;
            const i1: number = indices[3 * t + 1]!;
            const i2: number = indices[3 * t + 2]!;
            let ownedCorners: number = 0;
            if (mesh.owners![i0] === requiredOwnerIdx) ++ownedCorners;
            if (mesh.owners![i1] === requiredOwnerIdx) ++ownedCorners;
            if (mesh.owners![i2] === requiredOwnerIdx) ++ownedCorners;
            if (ownedCorners < 2) continue;
          }
          const centroid: AutoMovieVector3Tuple = triangleCentroid(positions, indices, t);
          if (part.requireSideMatch && part.side !== "midline" && sideOf(centroid) !== part.side) {
            continue;
          }
          const dx: number = centroid[0] - px;
          const dy: number = centroid[1] - py;
          const dz: number = centroid[2] - pz;
          if (dx * dx + dy * dy + dz * dz <= r2) {
            ++found;
          }
        }
      }
      if (found < minTri) {
        findings.push({
          stage,
          kind: "missingPart",
          side: part.side,
          feature: part.feature,
          detail: `Requested part ${part.feature} (${part.side}${part.owner ? `, owner=${part.owner}` : ""}) has ${found} physical triangles within ${(part.radius * 1000).toFixed(2)} mm of probe (required >= ${minTri}).`,
          measured: found,
          limit: minTri,
        });
      }
    }
  }

  // Opening/cavity first-hit passage depth and connected cyclically-ordered rim loop.
  if (spec.openings !== undefined && spec.openings.length > 0) {
    const physicalAdjacency: number[][] = Array.from({ length: physicalVertices }, () => []);
    for (const slot of edgeMap.values()) {
      physicalAdjacency[slot.a]!.push(slot.b);
      physicalAdjacency[slot.b]!.push(slot.a);
    }
    for (let o: number = 0; o < spec.openings.length; ++o) {
      inspectHumanStageOpening(
        stage,
        positions,
        indices,
        physicalPositions,
        physicalAdjacency,
        spec.openings[o]!,
        findings,
      );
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
  const referenced = vertexFaces.reduce((count, faces) => count + Number(faces.length > 0), 0);
  const eulerCharacteristic: number = referenced - edgesCount + triCount;
  const components: number = compVolumes.size;
  const closedSphereLike: boolean =
    components === 1 && openEdges === 0 && eulerCharacteristic === 2 &&
    nonManifoldEdges === 0 && nonManifoldVertices === 0 && duplicates === 0 && degenerate === 0;
  if (spec.expectedComponents !== undefined && components !== spec.expectedComponents) {
    findings.push({
      stage, kind: "componentMismatch", side: "midline", feature: "topology",
      measured: components, limit: spec.expectedComponents,
      detail: `Found ${components} connected sheets, expected ${spec.expectedComponents}.`,
    });
  }
  if (spec.expectedEuler !== undefined && eulerCharacteristic !== spec.expectedEuler) {
    findings.push({
      stage,
      kind: "eulerMismatch",
      side: "midline",
      feature: "topology",
      detail: `Mesh Euler characteristic is ${eulerCharacteristic} across ${components} components (expected ${spec.expectedEuler}).`,
      measured: eulerCharacteristic,
      limit: spec.expectedEuler,
    });
  }

  return {
    stage,
    vertices: referenced,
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
    ...(outside && { outside }),
    findings,
  };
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
