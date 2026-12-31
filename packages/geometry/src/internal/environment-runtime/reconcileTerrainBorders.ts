import type {
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { createGroundWeld } from "../graded-ground/createGroundWeld";
import { groundClipDistance } from "../graded-ground/groundClipDistance";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { segmentShare } from "../segment-geometry/segmentShare";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { VISUAL_APPROXIMATION_POLICY } from "../visual-tolerance/VISUAL_APPROXIMATION_POLICY";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentOutline } from "./environmentOutline";
import { planPieces } from "./planPieces";
import { prepareBorderGround } from "./prepareBorderGround";
import { refineBorderStations } from "./refineBorderStations";
import { terrainBorderStations } from "./terrainBorderStations";

/** Greatest fold between two grounds that a drawn surface is allowed to hide, in radians. */
const FOLD: number = (VISUAL_APPROXIMATION_POLICY.maxRotationDegrees * Math.PI) / 180;

/** Shares of a stretch at which it is read: its middle and just inside both creases that end it. */
const INNER_SHARES: readonly number[] = [1 / 1024, 0.5, 1023 / 1024];

/** A place on a border at the share `t` of its length, and the height that both sides take there. */
interface IBorderSample {
  readonly t: number;
  readonly x: number;
  readonly z: number;
  targetY: number;
}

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
 *
 * Heights and water levels have to agree within the weld distance of both parcels,
 * because `walkableGroups` joins two floors under no wider one. A fold counts above the
 * greatest rotation and a width above the greatest relative size that
 * `VISUAL_APPROXIMATION_POLICY` leaves unseen.
 *
 * The stations are the stated features of both grounds, with more between them until each
 * graded ground keeps to the line of every stretch as closely as a mesh drawn from it. A
 * difference that no station reads therefore stays within what the two drawings leave.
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

  // Prepare each rule once, and ONLY for parcels participating in borders. Water anchored to the
  // ground keeps its declared level, so the declared rule stays readable after a blend replaces it.
  const grounds = new Map<IAutoMovieHeightRule, prepareBorderGround.IReader>();
  const groundOf = (rule: IAutoMovieHeightRule): prepareBorderGround.IReader => {
    let ground = grounds.get(rule);
    if (!ground) grounds.set(rule, (ground = prepareBorderGround(rule)));
    return ground;
  };
  const getDeclared = (parcel: reconcileTerrainBorders.IParcel): prepareBorderGround.IReader =>
    groundOf(parcel.rule);
  const getReconciled = (parcel: reconcileTerrainBorders.IParcel): prepareBorderGround.IReader =>
    groundOf(reconciledRules.get(parcel.id)!);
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
      const weld: number = placeWeldDistance([parcel, neighbor].flatMap((part) => {
        const near = edgeSegmentWorld(part, "minX");
        const far = edgeSegmentWorld(part, "maxX");
        return [near.start, near.end, far.start, far.end];
      }));
      const shared = sharedEdgeOverlap(segA.start, segA.end, segB.start, segB.end, weld);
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

      const readerA = getDeclared(parcel);
      const readerB = getDeclared(neighbor);
      const span: number = hypotBinary64(
        shared.end.x - shared.start.x,
        shared.end.z - shared.start.z,
      );

      // Interior one-sided unit inward normals (never probe outside a parcel's own footprint).
      const inwardA = edgeInwardNormalXZ(parcel.frame, border.edge);
      const inwardB = edgeInwardNormalXZ(neighbor.frame, border.neighborEdge);

      let maxHeightDiff: number = 0;
      const width = border.blendWidth;
      const place = (t: number): { readonly x: number; readonly z: number } => ({
        x: shared.start.x + (shared.end.x - shared.start.x) * t,
        z: shared.start.z + (shared.end.z - shared.start.z) * t,
      });
      // The division of a border and its stations ask for the same places.
      const heights = new Map<number, readonly [number, number]>();
      const read = (t: number): readonly [number, number] => {
        let pair = heights.get(t);
        if (!pair) {
          const { x, z } = place(t);
          pair = [readerA.height(x, z), readerB.height(x, z)];
          heights.set(t, pair);
        }
        return pair;
      };
      const mean = (t: number): number => {
        const [hA, hB] = read(t);
        return (hA + hB) * 0.5;
      };
      const strays = (from: number, to: number): readonly [number, number] => {
        const [a, b] = [place(from), place(to)];
        return [readerA.stray(a, b), readerB.stray(a, b)];
      };
      // Both sides climb evenly to the mean. A profile that strays from it by `e` folds the
      // border by `2 e / width`, so the lines between the stations stay within the fold's limit.
      const error: number = width === undefined ? 0
        : Math.min(parcel.terrain.tolerance, neighbor.terrain.tolerance, (width * FOLD) / 2);
      // The rim of a stated grid is a step, which the bound of a ground leaves out, so a blended
      // stretch is also read just inside both of its ends.
      const joinsEnds = (from: number, to: number): boolean => {
        const [first, last] = [mean(from), mean(to)];
        return [INNER_SHARES[0]!, INNER_SHARES[2]!].every((share) =>
          Math.abs(mean(from + (to - from) * share) - (first + (last - first) * share)) <= error);
      };
      const stations: readonly number[] = refineBorderStations(
        terrainBorderStations(shared.start, shared.end, parcel.rule, neighbor.rule),
        border.heightRule === "blend"
          ? (from, to) => {
              const [a, b] = strays(from, to);
              return (a + b) / 2 <= error && joinsEnds(from, to);
            }
          : (from, to) => {
              const [a, b] = strays(from, to);
              return a <= readerA.tolerance && b <= readerB.tolerance;
            },
        weld / span,
      );
      const sample = (t: number): IBorderSample => {
        const { x, z } = place(t);
        const [hA, hB] = read(t);
        props.onBorderSample?.({ x, y: hA, z });
        maxHeightDiff = Math.max(maxHeightDiff, Math.abs(hA - hB));
        const targetY: number =
          border.heightRule === "self"
            ? hA
            : border.heightRule === "neighbor"
              ? hB
              : (hA + hB) * 0.5;
        return { t, x, z, targetY };
      };
      const samples: IBorderSample[] = stations.map(sample);

      if (border.heightRule === "blend" && width !== undefined) {
        const first = samples[0]!;
        const last = samples[samples.length - 1]!;
        const start = corner(parcel, neighbor, first);
        const end = corner(parcel, neighbor, last);
        install.push(() => {
          // Resolve a shared corner before simplifying level runs. A later
          // seam can connect two pairs that were previously independent.
          const [low, high] = [start(), end()];
          const [rise, fall] = [low - first.targetY, high - last.targetY];
          // A height that a corner takes from another border fades out over the blend width, as
          // that border's own blend does, so the rest of this border keeps its mean.
          const fade: number = Math.min(1, width / span);
          for (const t of [...(rise ? [fade] : []), ...(fall ? [1 - fade] : [])]) {
            const next: number = samples.findIndex((s) => s.t >= t - weld / span);
            if (samples[next]!.t > t + weld / span) samples.splice(next, 0, sample(t));
          }
          if (rise || fall) for (const s of samples)
            s.targetY += rise * Math.max(0, 1 - s.t / fade) + fall * Math.max(0, (s.t - (1 - fade)) / fade);
          first.targetY = low;
          last.targetY = high;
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
          }
        });
      }

      // All probes and continuations read the final rules on both sides.
      inspect.push(() => {
        const postReaderA = getReconciled(parcel);
        const postReaderB = getReconciled(neighbor);
        let remainingHeightDiff = 0;
        let remainingSlopeDiff = 0;
        let remainingFold = 0;
        let remainingHeightAt = shared.start;
        let remainingSlopeAt = shared.start;
        let tallest = 0;
        const compare = (x: number, z: number, hA: number, hB: number): void => {
          tallest = Math.max(tallest, Math.abs(hA), Math.abs(hB));
          const diff: number = Math.abs(hA - hB);
          if (diff > remainingHeightDiff) {
            remainingHeightDiff = diff;
            remainingHeightAt = { x, y: hA, z };
          }
        };
        for (const [index, { t: station, ...at }] of samples.entries()) {
          compare(at.x, at.z, postReaderA.height(at.x, at.z), postReaderB.height(at.x, at.z));
          const prior: number = index ? samples[index - 1]!.t : station;
          // A crease that crosses the border has several slopes at its station, and stations
          // that part by rounding alone enclose no ground.
          if ((station - prior) * span <= weld) continue;
          for (const share of INNER_SHARES) {
            const { x, z } = place(prior + (station - prior) * share);
            const { height: hA, climb: a } = postReaderA.probe(x, z, inwardA);
            const { height: hB, climb: b } = postReaderB.probe(x, z, inwardB);
            compare(x, z, hA, hB);
            if (a === null || b === null) continue;
            // Both climbs run from the border into the neighbour.
            const climbA: number = a.x * inwardB.x + a.z * inwardB.z;
            const climbB: number = b.x * inwardB.x + b.z * inwardB.z;
            const slopeDiff: number = Math.abs(climbA - climbB);
            const fold: number = atan2Binary64(slopeDiff, 1 + climbA * climbB);
            if (fold > remainingFold) {
              remainingFold = fold;
              remainingSlopeDiff = slopeDiff;
              remainingSlopeAt = { x, y: (hA + hB) * 0.5, z };
            }
          }
        }

        if (remainingHeightDiff > Math.max(weld, weldDistance(tallest))) {
          faults.push(
            new EnvironmentFault(
              borderPath,
              `Border height mismatch of ${Number(remainingHeightDiff.toPrecision(6))} m between "${parcel.id}" and "${neighbor.id}" at (${Number(remainingHeightAt.x.toFixed(3))}, ${Number(remainingHeightAt.y.toFixed(3))}, ${Number(remainingHeightAt.z.toFixed(3))})`,
              undefined,
              undefined,
              remainingHeightDiff,
            ),
          );
        }
        if (remainingFold > FOLD) {
          faults.push(
            new EnvironmentFault(
              borderPath,
              `Border slope mismatch of ${Number(remainingSlopeDiff.toPrecision(6))} between "${parcel.id}" and "${neighbor.id}" at (${Number(remainingSlopeAt.x.toFixed(3))}, ${Number(remainingSlopeAt.y.toFixed(3))}, ${Number(remainingSlopeAt.z.toFixed(3))})`,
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
          getDeclared,
          shared,
          weld,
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
    const t: number = segmentShare(
      (qx - a.x) * abx + (qz - a.z) * abz,
      abx * abx + abz * abz,
    );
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
  weld: number,
): { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 } | null {
  const lenA: number = horizontalDistance(a0, a1);
  if (lenA <= weld) return null;
  const dx: number = (a1.x - a0.x) / lenA;
  const dz: number = (a1.z - a0.z) / lenA;
  const perpB0: number = Math.abs((b0.z - a0.z) * dx - (b0.x - a0.x) * dz);
  const perpB1: number = Math.abs((b1.z - a0.z) * dx - (b1.x - a0.x) * dz);
  if (perpB0 > weld || perpB1 > weld) return null;

  const t0: number = (b0.x - a0.x) * dx + (b0.z - a0.z) * dz;
  const t1: number = (b1.x - a0.x) * dx + (b1.z - a0.z) * dz;
  const lo: number = Math.max(0, Math.min(t0, t1));
  const hi: number = Math.min(lenA, Math.max(t0, t1));
  if (hi - lo <= weld) return null;
  return {
    start: { x: a0.x + dx * lo, y: a0.y, z: a0.z + dz * lo },
    end: { x: a0.x + dx * hi, y: a0.y, z: a0.z + dz * hi },
  };
}

type Span = readonly [number, number];
type Edge = { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 };

/** Intersect the shared edge with each convex piece, in metres from its start. */
function borderSpans(pieces: readonly IAutoMovieVector3[][], shared: Edge, weld: number): Span[] {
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
      else if (offset < -weld * hypotBinary64(x, z)) hi = -1;
      if (lo >= hi) break;
    }
    if (lo < hi) spans.push([lo, hi]);
  }
  return spans;
}

function waterSpans(
  body: NonNullable<IAutoMovieEnvironmentTerrain["water"]>[number],
  frame: IAutoMovieRigidTransform, shared: Edge, weld: number,
): Span[] {
  const area = environmentOutline(body.outline, frame);
  return borderSpans(planPieces(area.boundary, area.holes), shared, weld);
}

function waySpans(
  way: NonNullable<IAutoMovieEnvironmentTerrain["paths"]>[number],
  parcel: reconcileTerrainBorders.IParcel, shared: Edge, weld: number, kind: "paths" | "streams",
): Span[] {
  const key = kind + "/" + way.id;
  const drawn = parcel.faces?.filter(({ name }) =>
    kind === "streams" ? name === key : name.slice(0, name.lastIndexOf("/")) === key);
  if (drawn) return borderSpans(drawn.flatMap((face) => face.pieces), shared, weld);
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
  return borderSpans(pieces, shared, weld);
}

/** Whether two sizes of one feature differ by more than a drawing leaves unseen. */
function widthsDiffer(a: number, b: number): boolean {
  return Math.abs(a - b) > VISUAL_APPROXIMATION_POLICY.maxRelativeSize * Math.min(a, b);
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
  readerA: prepareBorderGround.IReader,
  declaredGround: (parcel: reconcileTerrainBorders.IParcel) => prepareBorderGround.IReader,
  shared: { readonly start: IAutoMovieVector3; readonly end: IAutoMovieVector3 },
  weld: number,
  borderPath: readonly (string | number)[],
  continuations: reconcileTerrainBorders.IContinuation[],
  faults: EnvironmentFault[],
): void {
  // Paths by public id.
  for (const pA of parcel.terrain.paths ?? []) {
    const pB = neighborFeatures.paths.get(pA.id);
    if (!pB) continue;
    const hit = common(waySpans(pA, parcel, shared, weld, "paths"),
      waySpans(pB, neighbor, shared, weld, "paths"), shared);
    if (!hit) continue;
    const at = { ...hit, y: readerA.height(hit.x, hit.z) };
    const widthDiff: number = Math.abs(pA.width - pB.width);
    if (widthsDiffer(pA.width, pB.width)) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "paths", pA.id],
          `Path "${pA.id}" width differs by ${Number(widthDiff.toPrecision(6))} m across border (${pA.width} m vs ${pB.width} m) at (${Number(at.x.toFixed(3))}, ${Number(at.y.toFixed(3))}, ${Number(at.z.toFixed(3))})`,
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
    const hit = common(waySpans(sA, parcel, shared, weld, "streams"),
      waySpans(sB, neighbor, shared, weld, "streams"), shared);
    if (!hit) continue;
    const at = { ...hit, y: readerA.height(hit.x, hit.z) };
    const widthDiff: number = Math.abs(sA.width - sB.width);
    if (widthsDiffer(sA.width, sB.width)) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "streams", sA.id],
          `Stream "${sA.id}" width differs by ${Number(widthDiff.toPrecision(6))} m across border (${sA.width} m vs ${sB.width} m) at (${Number(at.x.toFixed(3))}, ${Number(at.y.toFixed(3))}, ${Number(at.z.toFixed(3))})`,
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
    const hit = common(waterSpans(wA, parcel.frame, shared, weld),
      waterSpans(wB, neighbor.frame, shared, weld), shared);
    if (!hit) continue;
    const levelA = wA.levelAnchor ? declaredGround(parcel).height(hit.x, hit.z)
      : parcel.frame.position.y + wA.height;
    const levelB = wB.levelAnchor ? declaredGround(neighbor).height(hit.x, hit.z)
      : neighbor.frame.position.y + wB.height;
    const at = { ...hit, y: levelA };
    const levelDiff: number = Math.abs(levelA - levelB);
    if (levelDiff > Math.max(weld, weldDistance(Math.max(Math.abs(levelA), Math.abs(levelB))))) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "water", wA.id],
          `Still water "${wA.id}" level differs by ${Number(levelDiff.toPrecision(6))} m across border (${levelA} m vs ${levelB} m) at (${Number(at.x.toFixed(3))}, ${Number(at.y.toFixed(3))}, ${Number(at.z.toFixed(3))})`,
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
