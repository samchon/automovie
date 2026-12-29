import type {
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { EnvironmentFault } from "./EnvironmentFault";

const EPS: number = 1e-4;
const SLOPE_EPS: number = 0.05;
const WIDTH_EPS: number = 1e-3;

interface IFeatureIndex {
  readonly paths: ReadonlyMap<string, NonNullable<IAutoMovieEnvironmentTerrain["paths"]>[number]>;
  readonly streams: ReadonlyMap<string, NonNullable<IAutoMovieEnvironmentTerrain["streams"]>[number]>;
  readonly waters: ReadonlyMap<string, NonNullable<IAutoMovieEnvironmentTerrain["water"]>[number]>;
}

/**
 * Reconcile declared terrain border seams across adjacent parcels (#8816).
 *
 * Samples ONLY stations along each declared 1D shared border segment (independent
 * of parcel interior area), derives blended/matched border height adjustments,
 * links matching public-named paths, streams, and still water across the border,
 * and reports any remaining height, slope, or width difference at its world position.
 */
export function reconcileTerrainBorders(props: {
  readonly parcels: readonly reconcileTerrainBorders.IParcel[];
  readonly onBorderSample?: (point: IAutoMovieVector3) => void;
}): reconcileTerrainBorders.IResult {
  const byId = new Map<string, reconcileTerrainBorders.IParcel>();
  const reconciledRules = new Map<string, IAutoMovieHeightRule>();
  for (const p of props.parcels) {
    byId.set(p.id, p);
    reconciledRules.set(p.id, p.rule);
  }

  const faults: EnvironmentFault[] = [];
  const continuations: reconcileTerrainBorders.IContinuation[] = [];
  const seams: reconcileTerrainBorders.ISeamSummary[] = [];

  // Prepare ground rules and feature lookup maps lazily ONLY for parcels participating in borders.
  const readers = new Map<string, IGroundRule>();
  const getReader = (parcel: reconcileTerrainBorders.IParcel): IGroundRule => {
    let reader = readers.get(parcel.id);
    if (!reader) {
      reader = prepareGroundRule(reconciledRules.get(parcel.id) ?? parcel.rule);
      readers.set(parcel.id, reader);
    }
    return reader;
  };
  const featureMaps = new Map<string, IFeatureIndex>();
  const getFeatures = (parcel: reconcileTerrainBorders.IParcel): IFeatureIndex => {
    let idx = featureMaps.get(parcel.id);
    if (!idx) {
      idx = {
        paths: new Map((parcel.terrain.paths ?? []).map((p) => [p.id, p])),
        streams: new Map((parcel.terrain.streams ?? []).map((s) => [s.id, s])),
        waters: new Map((parcel.terrain.water ?? []).map((w) => [w.id, w])),
      };
      featureMaps.set(parcel.id, idx);
    }
    return idx;
  };

  for (const parcel of props.parcels) {
    const borders = parcel.terrain.borders ?? [];
    for (let bi: number = 0; bi < borders.length; ++bi) {
      const border = borders[bi]!;
      const borderPath: readonly (string | number)[] = [
        "entries",
        parcel.id,
        "content",
        "borders",
        bi,
      ];
      const neighborId: string = border.neighbor.join("/");
      const neighbor = byId.get(neighborId) ?? byId.get(border.neighbor[0]);
      if (!neighbor) {
        faults.push(
          new EnvironmentFault(
            [...borderPath, "neighbor"],
            `Terrain "${parcel.id}" border references missing neighbor "${neighborId}"`,
          ),
        );
        continue;
      }

      const segA = edgeSegmentWorld(parcel, border.edge);
      const segB = edgeSegmentWorld(neighbor, border.neighborEdge);
      const shared = sharedEdgeOverlap(segA.start, segA.end, segB.start, segB.end);
      if (shared === null) {
        faults.push(
          new EnvironmentFault(
            borderPath,
            `Terrain "${parcel.id}" (${border.edge}) does not meet neighbor "${neighbor.id}" (${border.neighborEdge})`,
          ),
        );
        continue;
      }

      if (border.heightRule === "blend") {
        const bw: number | undefined = border.blendWidth;
        if (!(bw !== undefined && Number.isFinite(bw) && bw > 0)) {
          faults.push(
            new EnvironmentFault(
              [...borderPath, "blendWidth"],
              `Blended border on "${parcel.id}" requires positive blendWidth`,
            ),
          );
          continue;
        }
      }

      const readerA = getReader(parcel);
      const readerB = getReader(neighbor);
      const span: number = hypotBinary64(
        shared.end.x - shared.start.x,
        shared.end.z - shared.start.z,
      );
      const rawStep: number = Math.min(
        parcel.terrain.tolerance * 4,
        neighbor.terrain.tolerance * 4,
        2,
      );
      const sampleStep: number = Math.max(1e-3, rawStep > 0 ? rawStep : 0.5);
      const steps: number = Math.max(4, Math.ceil(span / sampleStep));

      // Interior one-sided unit inward normals (never probe outside a parcel's own footprint).
      const inwardA = edgeInwardNormalXZ(parcel.frame, border.edge);
      const inwardB = edgeInwardNormalXZ(neighbor.frame, border.neighborEdge);
      const signA: number = inwardA.x * inwardB.x + inwardA.z * inwardB.z >= 0 ? 1 : -1;
      const probeDist: number = Math.min(
        0.25,
        parcel.terrain.width * 0.25,
        parcel.terrain.depth * 0.25,
        neighbor.terrain.width * 0.25,
        neighbor.terrain.depth * 0.25,
        span * 0.1,
      );

      let maxHeightDiff: number = 0;
      let worstHeightAt: IAutoMovieVector3 = shared.start;
      let maxSlopeDiff: number = 0;
      let worstSlopeAt: IAutoMovieVector3 = shared.start;
      const samples: {
        readonly x: number;
        readonly z: number;
        readonly targetY: number;
        readonly diff: number;
      }[] = [];

      for (let i: number = 0; i <= steps; ++i) {
        const t: number = i / steps;
        const x: number = shared.start.x + (shared.end.x - shared.start.x) * t;
        const z: number = shared.start.z + (shared.end.z - shared.start.z) * t;
        const hA: number = readerA.height(x, z);
        const hB: number = readerB.height(x, z);
        props.onBorderSample?.({ x, y: hA, z });

        const targetY: number =
          border.heightRule === "self"
            ? hA
            : border.heightRule === "neighbor"
              ? hB
              : (hA + hB) * 0.5;
        const diff: number = Math.abs(hA - hB);
        samples.push({ x, z, targetY, diff });
        if (diff > maxHeightDiff) {
          maxHeightDiff = diff;
          worstHeightAt = { x, y: hA, z };
        }

        if (probeDist > 0) {
          const slopeA: number =
            (signA * (readerA.height(x + inwardA.x * probeDist, z + inwardA.z * probeDist) - hA)) /
            probeDist;
          const slopeB: number =
            (readerB.height(x + inwardB.x * probeDist, z + inwardB.z * probeDist) - hB) /
            probeDist;
          const slopeDiff: number = Math.abs(slopeA - slopeB);
          if (slopeDiff > maxSlopeDiff) {
            maxSlopeDiff = slopeDiff;
            worstSlopeAt = { x, y: targetY, z };
          }
        }
      }

      // Build real blended border height rules when blending is declared, then measure the
      // actual post-rule residual at both stations and mid-station interiors.
      let remainingHeightDiff: number = maxHeightDiff;
      let remainingSlopeDiff: number = maxSlopeDiff;
      let remainingHeightAt: IAutoMovieVector3 = worstHeightAt;
      let remainingSlopeAt: IAutoMovieVector3 = worstSlopeAt;

      if (border.heightRule === "blend" && border.blendWidth !== undefined && border.blendWidth > 0) {
        const blendLine: IAutoMovieHeightRule.IShapedLine = {
          points: samples.map((s) => ({ x: s.x, z: s.z })),
          heights: samples.map((s) => s.targetY),
          falloffWidth: border.blendWidth,
        };
        const nextRuleA = applyBorderBlendRule(
          reconciledRules.get(parcel.id) ?? parcel.rule,
          parcel,
          blendLine,
          shared,
          border.blendWidth,
        );
        const nextRuleB = applyBorderBlendRule(
          reconciledRules.get(neighbor.id) ?? neighbor.rule,
          neighbor,
          blendLine,
          shared,
          border.blendWidth,
        );
        reconciledRules.set(parcel.id, nextRuleA);
        reconciledRules.set(neighbor.id, nextRuleB);
        const postReaderA = prepareGroundRule(nextRuleA);
        const postReaderB = prepareGroundRule(nextRuleB);
        readers.set(parcel.id, postReaderA);
        readers.set(neighbor.id, postReaderB);

        remainingHeightDiff = 0;
        remainingSlopeDiff = 0;
        const postProbe: number = Math.min(probeDist, border.blendWidth * 0.25);
        for (let i: number = 0; i <= steps * 2; ++i) {
          const t: number = i / (steps * 2);
          const x: number = shared.start.x + (shared.end.x - shared.start.x) * t;
          const z: number = shared.start.z + (shared.end.z - shared.start.z) * t;
          const hA: number = postReaderA.height(x, z);
          const hB: number = postReaderB.height(x, z);
          const diff: number = Math.abs(hA - hB);
          if (diff > remainingHeightDiff) {
            remainingHeightDiff = diff;
            remainingHeightAt = { x, y: hA, z };
          }
          if (postProbe > 0) {
            const slopeA: number =
              (signA * (postReaderA.height(x + inwardA.x * postProbe, z + inwardA.z * postProbe) - hA)) /
              postProbe;
            const slopeB: number =
              (postReaderB.height(x + inwardB.x * postProbe, z + inwardB.z * postProbe) - hB) /
              postProbe;
            const slopeDiff: number = Math.abs(slopeA - slopeB);
            if (slopeDiff > remainingSlopeDiff) {
              remainingSlopeDiff = slopeDiff;
              remainingSlopeAt = { x, y: (hA + hB) * 0.5, z };
            }
          }
        }
      }

      if (remainingHeightDiff > EPS) {
        faults.push(
          new EnvironmentFault(
            borderPath,
            `Border height mismatch of ${Number(remainingHeightDiff.toFixed(6))} m between "${parcel.id}" and "${neighbor.id}" at (${Number(remainingHeightAt.x.toFixed(3))}, ${Number(remainingHeightAt.y.toFixed(3))}, ${Number(remainingHeightAt.z.toFixed(3))})`,
            undefined,
            undefined,
            remainingHeightDiff,
          ),
        );
      } else if (remainingSlopeDiff > SLOPE_EPS) {
        faults.push(
          new EnvironmentFault(
            borderPath,
            `Border slope mismatch of ${Number(remainingSlopeDiff.toFixed(6))} between "${parcel.id}" and "${neighbor.id}" at (${Number(remainingSlopeAt.x.toFixed(3))}, ${Number(remainingSlopeAt.y.toFixed(3))}, ${Number(remainingSlopeAt.z.toFixed(3))})`,
            undefined,
            undefined,
            remainingSlopeDiff,
          ),
        );
      }

      // Continue matching public-named paths, streams, and waters across the shared border.
      continueNamedFeatures(
        parcel,
        neighbor,
        getFeatures(neighbor),
        getReader(parcel),
        shared,
        borderPath,
        continuations,
        faults,
      );

      seams.push({
        parcelId: parcel.id,
        neighborId: neighbor.id,
        edge: border.edge,
        neighborEdge: border.neighborEdge,
        heightRule: border.heightRule,
        start: shared.start,
        end: shared.end,
        samplesChecked: samples.length,
        initialHeightDiff: maxHeightDiff,
        remainingHeightDiff,
        remainingSlopeDiff,
        borderTargets: samples.map((s) => ({ x: s.x, y: s.targetY, z: s.z })),
      });
    }
  }

  return { seams, continuations, faults, reconciledRules };
}

function parcelExtent(parcel: reconcileTerrainBorders.IParcel): IAutoMovieHeightRule.IExtent {
  const along = rotateVector(parcel.frame.rotation, { x: 1, y: 0, z: 0 });
  return {
    x: parcel.frame.position.x,
    z: parcel.frame.position.z,
    along: { x: along.x, z: along.z },
    width: parcel.terrain.width,
    depth: parcel.terrain.depth,
  };
}

function applyBorderBlendRule(
  rule: IAutoMovieHeightRule,
  parcel: reconcileTerrainBorders.IParcel,
  blendLine: IAutoMovieHeightRule.IShapedLine,
  shared: { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 },
  blendWidth: number,
): IAutoMovieHeightRule {
  if (rule.kind === "constant") {
    return {
      kind: "graded",
      extent: parcelExtent(parcel),
      relief: {
        kind: "shaped",
        base: { kind: "plane", originHeight: rule.value, slopeX: 0, slopeZ: 0 },
        lines: [blendLine],
        order: "noise-then-shapes",
      },
      beds: [],
      tolerance: parcel.terrain.tolerance,
    };
  }
  if (rule.kind === "plane") {
    return {
      kind: "graded",
      extent: parcelExtent(parcel),
      relief: {
        kind: "shaped",
        base: rule,
        lines: [blendLine],
        order: "noise-then-shapes",
      },
      beds: [],
      tolerance: parcel.terrain.tolerance,
    };
  }
  if (rule.kind === "graded") {
    const baseRelief = rule.relief;
    const shaped: IAutoMovieHeightRule.IShaped =
      baseRelief.kind === "shaped"
        ? {
            ...baseRelief,
            lines: [...(baseRelief.lines ?? []), blendLine],
            order: "noise-then-shapes",
          }
        : baseRelief.kind === "plane"
          ? {
              kind: "shaped",
              base: baseRelief,
              lines: [blendLine],
              order: "noise-then-shapes",
            }
          : {
              kind: "shaped",
              base: { kind: "plane", originHeight: baseRelief.mean, slopeX: 0, slopeZ: 0 },
              noise: baseRelief,
              lines: [blendLine],
              order: "noise-then-shapes",
            };
    return { ...rule, relief: shaped };
  }
  // Heightfield: blend only lattice knots within `blendWidth` of the shared border segment.
  const samples = [...rule.samples];
  const minX: number = Math.min(shared.start.x, shared.end.x) - blendWidth;
  const maxX: number = Math.max(shared.start.x, shared.end.x) + blendWidth;
  const minZ: number = Math.min(shared.start.z, shared.end.z) - blendWidth;
  const maxZ: number = Math.max(shared.start.z, shared.end.z) + blendWidth;
  const cLo: number = Math.max(0, Math.floor((minX - rule.originX) / rule.spacingX));
  const cHi: number = Math.min(rule.columns - 1, Math.ceil((maxX - rule.originX) / rule.spacingX));
  const rLo: number = Math.max(0, Math.floor((minZ - rule.originZ) / rule.spacingZ));
  const rHi: number = Math.min(rule.rows - 1, Math.ceil((maxZ - rule.originZ) / rule.spacingZ));

  for (let r: number = rLo; r <= rHi; ++r) {
    const z: number = rule.originZ + r * rule.spacingZ;
    for (let c: number = cLo; c <= cHi; ++c) {
      const x: number = rule.originX + c * rule.spacingX;
      const nearest = nearestOnBorderLine(blendLine, x, z);
      if (nearest === null || nearest.distance >= blendWidth) continue;
      const w: number = 1 - nearest.distance / blendWidth;
      const idx: number = r * rule.columns + c;
      const prev: number = samples[idx]!;
      samples[idx] = prev + w * (nearest.height - prev);
    }
  }
  return { ...rule, samples };
}

function nearestOnBorderLine(
  line: IAutoMovieHeightRule.IShapedLine,
  qx: number,
  qz: number,
): { readonly distance: number; readonly height: number } | null {
  const n: number = line.points.length;
  if (n < 2) return null;
  let bestDist: number = Infinity;
  let bestHeight: number = 0;
  for (let i: number = 0; i + 1 < n; ++i) {
    const a = line.points[i]!;
    const b = line.points[i + 1]!;
    const abx: number = b.x - a.x;
    const abz: number = b.z - a.z;
    const lenSq: number = abx * abx + abz * abz;
    const t: number = lenSq > 0
      ? Math.max(0, Math.min(1, ((qx - a.x) * abx + (qz - a.z) * abz) / lenSq))
      : 0;
    const dx: number = qx - (a.x + t * abx);
    const dz: number = qz - (a.z + t * abz);
    const d: number = hypotBinary64(dx, dz);
    if (d < bestDist) {
      bestDist = d;
      bestHeight = line.heights[i]! + t * (line.heights[i + 1]! - line.heights[i]!);
    }
  }
  return bestDist < Infinity ? { distance: bestDist, height: bestHeight } : null;
}

function edgeInwardNormalXZ(
  frame: IAutoMovieRigidTransform,
  edge: IAutoMovieEnvironmentTerrain.Edge,
): { readonly x: number; readonly z: number } {
  const local: IAutoMovieVector3 =
    edge === "minX"
      ? { x: 1, y: 0, z: 0 }
      : edge === "maxX"
        ? { x: -1, y: 0, z: 0 }
        : edge === "minZ"
          ? { x: 0, y: 0, z: 1 }
          : { x: 0, y: 0, z: -1 };
  const world = rotateVector(frame.rotation, local);
  const len: number = hypotBinary64(world.x, world.z);
  return len > 0 ? { x: world.x / len, z: world.z / len } : { x: local.x, z: local.z };
}

function edgeSegmentWorld(
  parcel: reconcileTerrainBorders.IParcel,
  edge: IAutoMovieEnvironmentTerrain.Edge,
): { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 } {
  const { width, depth } = parcel.terrain;
  const toWorld = preparePoint(parcel.frame);
  if (edge === "minX") {
    return { start: toWorld({ x: 0, y: 0, z: 0 }), end: toWorld({ x: 0, y: 0, z: depth }) };
  }
  if (edge === "maxX") {
    return { start: toWorld({ x: width, y: 0, z: 0 }), end: toWorld({ x: width, y: 0, z: depth }) };
  }
  if (edge === "minZ") {
    return { start: toWorld({ x: 0, y: 0, z: 0 }), end: toWorld({ x: width, y: 0, z: 0 }) };
  }
  return { start: toWorld({ x: 0, y: 0, z: depth }), end: toWorld({ x: width, y: 0, z: depth }) };
}

function sharedEdgeOverlap(
  a0: IAutoMovieVector3,
  a1: IAutoMovieVector3,
  b0: IAutoMovieVector3,
  b1: IAutoMovieVector3,
): { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 } | null {
  const lenA: number = hypotBinary64(a1.x - a0.x, a1.z - a0.z);
  if (lenA <= EPS) return null;
  const dx: number = (a1.x - a0.x) / lenA;
  const dz: number = (a1.z - a0.z) / lenA;
  const perpB0: number = Math.abs((b0.z - a0.z) * dx - (b0.x - a0.x) * dz);
  const perpB1: number = Math.abs((b1.z - a0.z) * dx - (b1.x - a0.x) * dz);
  if (perpB0 > EPS || perpB1 > EPS) return null;

  const t0: number = (b0.x - a0.x) * dx + (b0.z - a0.z) * dz;
  const t1: number = (b1.x - a0.x) * dx + (b1.z - a0.z) * dz;
  const lo: number = Math.max(0, Math.min(t0, t1));
  const hi: number = Math.min(lenA, Math.max(t0, t1));
  if (hi - lo <= EPS) return null;
  return {
    start: { x: a0.x + dx * lo, y: a0.y, z: a0.z + dz * lo },
    end: { x: a0.x + dx * hi, y: a0.y, z: a0.z + dz * hi },
  };
}

function polylineCrossingOnBorder(
  points: readonly { readonly type: string; readonly x?: number; readonly z?: number }[],
  toWorld: (p: IAutoMovieVector3) => IAutoMovieVector3,
  shared: { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 },
): { readonly x: number; readonly z: number } | null {
  const worldPts: IAutoMovieVector3[] = [];
  for (const pt of points) {
    if (pt.type === "local" && typeof pt.x === "number" && typeof pt.z === "number") {
      worldPts.push(toWorld({ x: pt.x, y: 0, z: pt.z }));
    }
  }
  if (worldPts.length === 0) return null;
  const sx: number = shared.end.x - shared.start.x;
  const sz: number = shared.end.z - shared.start.z;
  const sLenSq: number = sx * sx + sz * sz;
  if (!(sLenSq > 0)) return null;

  // First check exact segment-to-border intersection.
  for (let i: number = 0; i + 1 < worldPts.length; ++i) {
    const a = worldPts[i]!;
    const b = worldPts[i + 1]!;
    const rx: number = b.x - a.x;
    const rz: number = b.z - a.z;
    const denom: number = rx * sz - rz * sx;
    if (Math.abs(denom) > 1e-12) {
      const qpx: number = shared.start.x - a.x;
      const qpz: number = shared.start.z - a.z;
      const t: number = (qpx * sz - qpz * sx) / denom;
      const u: number = (qpx * rz - qpz * rx) / denom;
      if (t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) {
        const uc: number = Math.max(0, Math.min(1, u));
        return { x: shared.start.x + uc * sx, z: shared.start.z + uc * sz };
      }
    }
  }

  // Fallback: closest vertex projection onto the shared border segment.
  let bestDist: number = Infinity;
  let bestPt: { readonly x: number; readonly z: number } | null = null;
  for (const p of worldPts) {
    const u: number = Math.max(
      0,
      Math.min(1, ((p.x - shared.start.x) * sx + (p.z - shared.start.z) * sz) / sLenSq),
    );
    const cx: number = shared.start.x + u * sx;
    const cz: number = shared.start.z + u * sz;
    const d: number = hypotBinary64(p.x - cx, p.z - cz);
    if (d < bestDist) {
      bestDist = d;
      bestPt = { x: cx, z: cz };
    }
  }
  return bestPt;
}

function outlineCrossingOnBorder(
  outline: NonNullable<IAutoMovieEnvironmentTerrain["water"]>[number]["outline"],
  toWorld: (p: IAutoMovieVector3) => IAutoMovieVector3,
  shared: { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 },
): { readonly x: number; readonly z: number } | null {
  const localRing: { readonly type: "local"; readonly x: number; readonly z: number }[] =
    outline.type === "rectangle"
      ? [
          { type: "local", x: outline.x, z: outline.z },
          { type: "local", x: outline.x + outline.width, z: outline.z },
          { type: "local", x: outline.x + outline.width, z: outline.z + outline.depth },
          { type: "local", x: outline.x, z: outline.z + outline.depth },
          { type: "local", x: outline.x, z: outline.z },
        ]
      : outline.vertices.length > 0
        ? [
            ...outline.vertices.map((v) => ({ type: "local" as const, x: v.x, z: v.z })),
            { type: "local", x: outline.vertices[0]!.x, z: outline.vertices[0]!.z },
          ]
        : [];
  return polylineCrossingOnBorder(localRing, toWorld, shared);
}

function continueNamedFeatures(
  parcel: reconcileTerrainBorders.IParcel,
  neighbor: reconcileTerrainBorders.IParcel,
  neighborFeatures: IFeatureIndex,
  readerA: IGroundRule,
  shared: { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 },
  borderPath: readonly (string | number)[],
  continuations: reconcileTerrainBorders.IContinuation[],
  faults: EnvironmentFault[],
): void {
  const midpoint: IAutoMovieVector3 = {
    x: (shared.start.x + shared.end.x) * 0.5,
    y: (shared.start.y + shared.end.y) * 0.5,
    z: (shared.start.z + shared.end.z) * 0.5,
  };
  const toWorldA = preparePoint(parcel.frame);

  // Paths by public id.
  for (const pA of parcel.terrain.paths ?? []) {
    const pB = neighborFeatures.paths.get(pA.id);
    if (!pB) continue;
    const hit = polylineCrossingOnBorder(pA.points, toWorldA, shared);
    const at: IAutoMovieVector3 = hit
      ? { x: hit.x, y: readerA.height(hit.x, hit.z), z: hit.z }
      : midpoint;
    const widthDiff: number = Math.abs(pA.width - pB.width);
    if (widthDiff > WIDTH_EPS) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "paths", pA.id],
          `Path "${pA.id}" width differs by ${Number(widthDiff.toFixed(6))} m across border (${pA.width} m vs ${pB.width} m) at (${Number(at.x.toFixed(3))}, ${Number(at.y.toFixed(3))}, ${Number(at.z.toFixed(3))})`,
          undefined,
          undefined,
          widthDiff,
        ),
      );
    }
    continuations.push({
      kind: "path",
      name: pA.id,
      fromParcel: parcel.id,
      toParcel: neighbor.id,
      width: Math.min(pA.width, pB.width),
      at,
    });
  }

  // Streams by public id.
  for (const sA of parcel.terrain.streams ?? []) {
    const sB = neighborFeatures.streams.get(sA.id);
    if (!sB) continue;
    const hit = polylineCrossingOnBorder(sA.points, toWorldA, shared);
    const at: IAutoMovieVector3 = hit
      ? { x: hit.x, y: readerA.height(hit.x, hit.z), z: hit.z }
      : midpoint;
    const widthDiff: number = Math.abs(sA.width - sB.width);
    if (widthDiff > WIDTH_EPS) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "streams", sA.id],
          `Stream "${sA.id}" width differs by ${Number(widthDiff.toFixed(6))} m across border (${sA.width} m vs ${sB.width} m) at (${Number(at.x.toFixed(3))}, ${Number(at.y.toFixed(3))}, ${Number(at.z.toFixed(3))})`,
          undefined,
          undefined,
          widthDiff,
        ),
      );
    }
    continuations.push({
      kind: "stream",
      name: sA.id,
      fromParcel: parcel.id,
      toParcel: neighbor.id,
      width: Math.min(sA.width, sB.width),
      at,
    });
  }

  // Still waters by public id.
  for (const wA of parcel.terrain.water ?? []) {
    const wB = neighborFeatures.waters.get(wA.id);
    if (!wB) continue;
    const hit = outlineCrossingOnBorder(wA.outline, toWorldA, shared);
    const levelA: number = parcel.frame.position.y + wA.height;
    const levelB: number = neighbor.frame.position.y + wB.height;
    const at: IAutoMovieVector3 = hit
      ? { x: hit.x, y: levelA, z: hit.z }
      : { x: midpoint.x, y: levelA, z: midpoint.z };
    const levelDiff: number = Math.abs(levelA - levelB);
    if (levelDiff > EPS) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "water", wA.id],
          `Still water "${wA.id}" level differs by ${Number(levelDiff.toFixed(6))} m across border (${levelA} m vs ${levelB} m) at (${Number(at.x.toFixed(3))}, ${Number(at.y.toFixed(3))}, ${Number(at.z.toFixed(3))})`,
          undefined,
          undefined,
          levelDiff,
        ),
      );
    }
    continuations.push({
      kind: "water",
      name: wA.id,
      fromParcel: parcel.id,
      toParcel: neighbor.id,
      level: levelA,
      at,
    });
  }
}

export namespace reconcileTerrainBorders {
  export interface IParcel {
    readonly id: string;
    readonly terrain: IAutoMovieEnvironmentTerrain;
    readonly frame: IAutoMovieRigidTransform;
    readonly rule: IAutoMovieHeightRule;
  }

  export interface IContinuation {
    readonly kind: "path" | "stream" | "water";
    readonly name: string;
    readonly fromParcel: string;
    readonly toParcel: string;
    readonly width?: number;
    readonly level?: number;
    readonly at: IAutoMovieVector3;
  }

  export interface ISeamSummary {
    readonly parcelId: string;
    readonly neighborId: string;
    readonly edge: IAutoMovieEnvironmentTerrain.Edge;
    readonly neighborEdge: IAutoMovieEnvironmentTerrain.Edge;
    readonly heightRule: "self" | "neighbor" | "blend";
    readonly start: IAutoMovieVector3;
    readonly end: IAutoMovieVector3;
    readonly samplesChecked: number;
    readonly initialHeightDiff: number;
    readonly remainingHeightDiff: number;
    readonly remainingSlopeDiff: number;
    readonly borderTargets: readonly IAutoMovieVector3[];
  }

  export interface IResult {
    readonly seams: readonly ISeamSummary[];
    readonly continuations: readonly IContinuation[];
    readonly faults: readonly EnvironmentFault[];
    readonly reconciledRules: ReadonlyMap<string, IAutoMovieHeightRule>;
  }
}
