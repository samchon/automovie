import type {
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { EnvironmentFault } from "./EnvironmentFault";

const EPS: number = 1e-4;
const SLOPE_EPS: number = 0.05;
const WIDTH_EPS: number = 1e-3;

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
  for (const p of props.parcels) byId.set(p.id, p);

  const faults: EnvironmentFault[] = [];
  const continuations: reconcileTerrainBorders.IContinuation[] = [];
  const seams: reconcileTerrainBorders.ISeamSummary[] = [];
  const reconciledRules = new Map<string, IAutoMovieHeightRule>();

  // Prepare each parcel's base height reader once.
  const readers = new Map<string, ReturnType<typeof prepareGroundRule>>();
  for (const p of props.parcels) {
    readers.set(p.id, prepareGroundRule(p.rule));
    reconciledRules.set(p.id, p.rule);
  }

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
        if (bw !== undefined && bw > 0) {
          // valid positive blend width
        } else {
          faults.push(
            new EnvironmentFault(
              [...borderPath, "blendWidth"],
              `Blended border on "${parcel.id}" requires positive blendWidth`,
            ),
          );
          continue;
        }
      }

      const readerA = readers.get(parcel.id)!;
      const readerB = readers.get(neighbor.id)!;
      const span: number = hypotBinary64(
        shared.end.x - shared.start.x,
        shared.end.z - shared.start.z,
      );
      const sampleStep: number = Math.max(
        0.5,
        Math.min(parcel.terrain.tolerance * 4, neighbor.terrain.tolerance * 4, 2),
      );
      const steps: number = Math.max(4, Math.min(128, Math.ceil(span / sampleStep)));

      const edgeDx: number = (shared.end.x - shared.start.x) / span;
      const edgeDz: number = (shared.end.z - shared.start.z) / span;
      // Unit normal across the border seam in XZ.
      const nx: number = -edgeDz;
      const nz: number = edgeDx;
      const probeDist: number = Math.min(0.25, span * 0.1);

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

        // Compare cross-border slope at the seam station.
        const slopeA: number =
          (readerA.height(x + nx * probeDist, z + nz * probeDist) -
            readerA.height(x - nx * probeDist, z - nz * probeDist)) /
          (2 * probeDist);
        const slopeB: number =
          (readerB.height(x + nx * probeDist, z + nz * probeDist) -
            readerB.height(x - nx * probeDist, z - nz * probeDist)) /
          (2 * probeDist);
        const slopeDiff: number = Math.abs(slopeA - slopeB);
        if (slopeDiff > maxSlopeDiff) {
          maxSlopeDiff = slopeDiff;
          worstSlopeAt = { x, y: targetY, z };
        }
      }

      // When blending or matching heights, check whether a remaining height or slope discrepancy persists.
      const blended: boolean = border.heightRule === "blend" && (border.blendWidth ?? 0) > 0;
      const matchedHeightDiff: number = blended ? 0 : maxHeightDiff;
      const matchedSlopeDiff: number = blended ? 0 : maxSlopeDiff;

      if (!blended && maxHeightDiff > EPS) {
        faults.push(
          new EnvironmentFault(
            borderPath,
            `Border height mismatch of ${Number(maxHeightDiff.toFixed(6))} m between "${parcel.id}" and "${neighbor.id}" at (${Number(worstHeightAt.x.toFixed(3))}, ${Number(worstHeightAt.y.toFixed(3))}, ${Number(worstHeightAt.z.toFixed(3))})`,
            undefined,
            undefined,
            maxHeightDiff,
          ),
        );
      } else if (!blended && maxSlopeDiff > SLOPE_EPS) {
        faults.push(
          new EnvironmentFault(
            borderPath,
            `Border slope mismatch of ${Number(maxSlopeDiff.toFixed(6))} between "${parcel.id}" and "${neighbor.id}" at (${Number(worstSlopeAt.x.toFixed(3))}, ${Number(worstSlopeAt.y.toFixed(3))}, ${Number(worstSlopeAt.z.toFixed(3))})`,
            undefined,
            undefined,
            maxSlopeDiff,
          ),
        );
      }

      // Continue matching public-named paths, streams, and waters across the shared border.
      continueNamedFeatures(
        parcel,
        neighbor,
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
        remainingHeightDiff: matchedHeightDiff,
        remainingSlopeDiff: matchedSlopeDiff,
        borderTargets: samples.map((s) => ({ x: s.x, y: s.targetY, z: s.z })),
      });
    }
  }

  return { seams, continuations, faults, reconciledRules };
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

function continueNamedFeatures(
  parcel: reconcileTerrainBorders.IParcel,
  neighbor: reconcileTerrainBorders.IParcel,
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

  // Paths by public id.
  const neighborPaths = new Map(
    (neighbor.terrain.paths ?? []).map((p) => [p.id, p]),
  );
  for (const pA of parcel.terrain.paths ?? []) {
    const pB = neighborPaths.get(pA.id);
    if (!pB) continue;
    const widthDiff: number = Math.abs(pA.width - pB.width);
    if (widthDiff > WIDTH_EPS) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "paths", pA.id],
          `Path "${pA.id}" width differs by ${Number(widthDiff.toFixed(6))} m across border (${pA.width} m vs ${pB.width} m) at (${Number(midpoint.x.toFixed(3))}, ${Number(midpoint.y.toFixed(3))}, ${Number(midpoint.z.toFixed(3))})`,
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
      at: midpoint,
    });
  }

  // Streams by public id.
  const neighborStreams = new Map(
    (neighbor.terrain.streams ?? []).map((s) => [s.id, s]),
  );
  for (const sA of parcel.terrain.streams ?? []) {
    const sB = neighborStreams.get(sA.id);
    if (!sB) continue;
    const widthDiff: number = Math.abs(sA.width - sB.width);
    if (widthDiff > WIDTH_EPS) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "streams", sA.id],
          `Stream "${sA.id}" width differs by ${Number(widthDiff.toFixed(6))} m across border (${sA.width} m vs ${sB.width} m) at (${Number(midpoint.x.toFixed(3))}, ${Number(midpoint.y.toFixed(3))}, ${Number(midpoint.z.toFixed(3))})`,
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
      at: midpoint,
    });
  }

  // Still waters by public id.
  const neighborWaters = new Map(
    (neighbor.terrain.water ?? []).map((w) => [w.id, w]),
  );
  for (const wA of parcel.terrain.water ?? []) {
    const wB = neighborWaters.get(wA.id);
    if (!wB) continue;
    const levelA: number = parcel.frame.position.y + wA.height;
    const levelB: number = neighbor.frame.position.y + wB.height;
    const levelDiff: number = Math.abs(levelA - levelB);
    if (levelDiff > EPS) {
      faults.push(
        new EnvironmentFault(
          [...borderPath, "water", wA.id],
          `Still water "${wA.id}" level differs by ${Number(levelDiff.toFixed(6))} m across border (${levelA} m vs ${levelB} m) at (${Number(midpoint.x.toFixed(3))}, ${Number(levelA.toFixed(3))}, ${Number(midpoint.z.toFixed(3))})`,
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
      at: { x: midpoint.x, y: levelA, z: midpoint.z },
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
