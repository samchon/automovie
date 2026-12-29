import type {
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { createGroundWeld } from "../graded-ground/createGroundWeld";
import { groundClipDistance } from "../graded-ground/groundClipDistance";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGroundRule } from "../surface-ground/IGroundRule";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentOutline } from "./environmentOutline";
import { planPieces } from "./planPieces";
import { terrainBorderStations } from "./terrainBorderStations";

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

  const findings: EnvironmentFault[][] = [];
  const corner = prepareCornerTargets();
  const install: (() => void)[] = [];
  const inspect: (() => void)[] = [];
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
      const faults: EnvironmentFault[] = [];
      findings.push(faults);
      const borderPath: readonly (string | number)[] = [
        "entries",
        parcel.id,
        "content",
        "borders",
        bi,
      ];
      const neighborId: string = border.neighbor.join("/");
      const neighbor = byId.get(neighborId);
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
        if (bw === undefined || bw <= 0) {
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
      const samples: {
        readonly x: number;
        readonly z: number;
        targetY: number;
      }[] = [];

      const stations = terrainBorderStations(shared.start, shared.end, parcel.rule, neighbor.rule, steps);
      for (const t of stations) {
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
        samples.push({ x, z, targetY });
        if (diff > maxHeightDiff) maxHeightDiff = diff;
      }

      const width = border.blendWidth;
      if (border.heightRule === "blend" && width !== undefined) {
        const first = samples[0]!;
        const last = samples[samples.length - 1]!;
        const start = corner(parcel, neighbor, first);
        const end = corner(parcel, neighbor, last);
        install.push(() => {
          // Resolve a shared corner before simplifying level runs. A later
          // seam can connect two pairs that were previously independent.
          first.targetY = start();
          last.targetY = end();
          const knots = samples.filter(({ targetY }, i) =>
            targetY !== samples[i - 1]?.targetY || targetY !== samples[i + 1]?.targetY);
          const line: IAutoMovieHeightRule.IShapedLine = {
            points: knots.map((s) => ({ x: s.x, z: s.z })),
            heights: knots.map((s) => s.targetY),
            falloffWidth: width,
          };
          for (const part of [parcel, neighbor]) {
            const rule = reconciledRules.get(part.id)!;
            reconciledRules.set(part.id, applyBorderBlendRule(rule, part, line, shared, width));
            readers.delete(part.id);
          }
        });
      }

      // All probes and continuations read the final rules on both sides.
      inspect.push(() => {
        const postReaderA = getReader(parcel);
        const postReaderB = getReader(neighbor);
        let remainingHeightDiff = 0;
        let remainingSlopeDiff = 0;
        let remainingHeightAt = shared.start;
        let remainingSlopeAt = shared.start;
        const postProbe = width === undefined ? probeDist : Math.min(probeDist, width * 0.25);
        for (const [index, station] of stations.entries()) for (const t of index
          ? [(stations[index - 1]! + station) / 2, station] : [station]) {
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
          postReaderA,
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
      });
    }
  }

  for (const apply of install) apply();
  for (const measure of inspect) measure();
  return { seams, continuations, faults: findings.flat(), reconciledRules };
}

/**
 * The first declared profile sets a corner's height for its connected
 * parcels. Weld on each parcel separately so a step or a disconnected
 * pair at the same plan point remains independent.
 */
function prepareCornerTargets() {
  const parcels = new Map<string, {
    weld: ReturnType<typeof createGroundWeld>;
    nodes: number[];
  }>();
  const parents: number[] = [];
  const heights: number[] = [];
  return (
    a: reconcileTerrainBorders.IParcel,
    b: reconcileTerrainBorders.IParcel,
    point: { x: number; z: number; targetY: number },
  ): (() => number) => {
    const node = parents.length;
    parents.push(node);
    heights.push(point.targetY);
    for (const parcel of [a, b]) {
      let corners = parcels.get(parcel.id);
      if (!corners) {
        corners = { weld: createGroundWeld(groundClipDistance(parcelExtent(parcel))), nodes: [] };
        parcels.set(parcel.id, corners);
      }
      const index = corners.weld.index(point);
      const previous = corners.nodes[index];
      if (previous === undefined) corners.nodes[index] = node;
      else {
        const left = findDisjointSet(parents, previous);
        const right = findDisjointSet(parents, node);
        parents[Math.max(left, right)] = Math.min(left, right);
      }
    }
    return () => heights[findDisjointSet(parents, node)]!;
  };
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
  if (rule.kind === "constant" || rule.kind === "plane") {
    return {
      kind: "graded",
      extent: parcelExtent(parcel),
      relief: rule.kind === "plane" ? rule :
        { kind: "plane", originHeight: rule.value, slopeX: 0, slopeZ: 0 },
      beds: [],
      borderBlends: [blendLine],
      tolerance: parcel.terrain.tolerance,
    };
  }
  if (rule.kind === "graded")
    return { ...rule, borderBlends: [...(rule.borderBlends ?? []), blendLine] };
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

type Span = readonly [number, number];
type Edge = { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 };

/** Intersect the shared edge with each convex piece, in metres from its start. */
function borderSpans(pieces: readonly IAutoMovieVector3[][], shared: Edge): Span[] {
  const dx = shared.end.x - shared.start.x;
  const dz = shared.end.z - shared.start.z;
  const length = hypotBinary64(dx, dz);
  const spans: Span[] = [];
  for (const piece of pieces) {
    let lo = 0;
    let hi = length;
    for (const [i, a] of piece.entries()) {
      const b = piece[(i + 1) % piece.length]!;
      const x = b.x - a.x;
      const z = b.z - a.z;
      const offset = x * (shared.start.z - a.z) - z * (shared.start.x - a.x);
      const rate = (x * dz - z * dx) / length;
      if (rate > 0) lo = Math.max(lo, -offset / rate);
      else if (rate < 0) hi = Math.min(hi, -offset / rate);
      else if (offset < -EPS * hypotBinary64(x, z)) hi = -1;
      if (lo >= hi) break;
    }
    if (lo < hi) spans.push([lo, hi]);
  }
  return spans;
}

function waterSpans(
  body: NonNullable<IAutoMovieEnvironmentTerrain["water"]>[number],
  frame: IAutoMovieRigidTransform, shared: Edge,
): Span[] {
  const area = environmentOutline(body.outline, frame);
  return borderSpans(planPieces(area.boundary, area.holes), shared);
}

function waySpans(
  way: NonNullable<IAutoMovieEnvironmentTerrain["paths"]>[number],
  parcel: reconcileTerrainBorders.IParcel, shared: Edge, kind: "paths" | "streams",
): Span[] {
  const key = kind + "/" + way.id;
  const drawn = parcel.faces?.filter(({ name }) =>
    kind === "streams" ? name === key : name.slice(0, name.lastIndexOf("/")) === key);
  if (drawn) return borderSpans(drawn.flatMap((face) => face.pieces), shared);
  const world = preparePoint(parcel.frame);
  const pieces: IAutoMovieVector3[][] = [];
  for (let i = 1; i < way.points.length; ++i) {
    const p = way.points[i - 1]!;
    const q = way.points[i]!;
    if (p.type !== "local" || q.type !== "local") continue;
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const length = hypotBinary64(dx, dz);
    if (!length) continue;
    const w = way.width / (2 * length);
    const corner = (u: typeof p, side: number) =>
      world({ x: u.x + side * w * dz, y: 0, z: u.z - side * w * dx });
    pieces.push([corner(p, 1), corner(q, 1), corner(q, -1), corner(p, -1)]);
  }
  return borderSpans(pieces, shared);
}

function common(a: Span[], b: Span[], shared: Edge): IAutoMovieVector3 | null {
  const dx = shared.end.x - shared.start.x;
  const dz = shared.end.z - shared.start.z;
  for (const left of a) for (const right of b) {
    const lo = Math.max(left[0], right[0]);
    const hi = Math.min(left[1], right[1]);
    if (hi <= lo) continue;
    const t = (lo + hi) / (2 * hypotBinary64(dx, dz));
    return { x: shared.start.x + dx * t, y: 0, z: shared.start.z + dz * t };
  }
  return null;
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
  // Paths by public id.
  for (const pA of parcel.terrain.paths ?? []) {
    const pB = neighborFeatures.paths.get(pA.id);
    if (!pB) continue;
    const hit = common(waySpans(pA, parcel, shared, "paths"), waySpans(pB, neighbor, shared, "paths"), shared);
    if (!hit) continue;
    const at = { ...hit, y: readerA.height(hit.x, hit.z) };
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
    const hit = common(waySpans(sA, parcel, shared, "streams"), waySpans(sB, neighbor, shared, "streams"), shared);
    if (!hit) continue;
    const at = { ...hit, y: readerA.height(hit.x, hit.z) };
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
    const hit = common(waterSpans(wA, parcel.frame, shared), waterSpans(wB, neighbor.frame, shared), shared);
    if (!hit) continue;
    const levelA = wA.levelAnchor ? prepareGroundRule(parcel.rule).height(hit.x, hit.z)
      : parcel.frame.position.y + wA.height;
    const levelB = wB.levelAnchor ? prepareGroundRule(neighbor.rule).height(hit.x, hit.z)
      : neighbor.frame.position.y + wB.height;
    const at = { ...hit, y: levelA };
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
    readonly faces?: IEnvironmentState.ITerrain["faces"];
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
