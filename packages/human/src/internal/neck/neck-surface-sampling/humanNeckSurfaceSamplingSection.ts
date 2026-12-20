import {
  AutoMovieGeometryLoftFrame,
  AutoMovieGeometryLoftParameter,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import { AutoMovieCoreLoftChain } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanNeckSurface,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_NECK_SURFACE_SAMPLING_PHASES } from "./HUMAN_NECK_SURFACE_SAMPLING_PHASES";

/**
 * Copy one source ring and its independent dense measurement in metres.
 */
export function humanNeckSurfaceSamplingSection(
  chain: IAutoMovieLoftChain,
  station: number,
  requestedHeight: number,
  phases: readonly number[],
  scale: number,
  placement: ReturnType<typeof AutoMovieCoreLoftChain.placement> =
    AutoMovieCoreLoftChain.placement(chain, station),
): IAutoMovieResult<IAutoMovieHumanNeckSurface.ISection, IAutoMovieGeometryError, null> {
  if (!placement.success) return placement;
  const { frame, axis }: typeof placement.value = placement.value;
  // An emitted phase may also measure the perimeter. Observe it just once.
  const unique: number[] = [
    ...new Set([...phases, ...HUMAN_NECK_SURFACE_SAMPLING_PHASES]),
  ];
  const sampled: ReturnType<typeof AutoMovieCoreLoftChain.ring> =
    AutoMovieCoreLoftChain.ring(chain, station, unique);
  const warnings: IAutoMovieGeometryError[] = [
    ...(placement.warnings ?? []),
    ...(sampled.warnings ?? []),
  ];
  if (!sampled.success) return { ...sampled, warnings };
  const byPhase: Map<number, AutoMovieVector3Tuple> = new Map();
  for (const [index, phase] of unique.entries())
    byPhase.set(phase, sampled.value[index]!);
  const points: AutoMovieVector3Tuple[] =
    phases.map((phase: number): AutoMovieVector3Tuple => byPhase.get(phase)!);
  const dense: AutoMovieVector3Tuple[] = HUMAN_NECK_SURFACE_SAMPLING_PHASES.map(
    (phase: number): AutoMovieVector3Tuple => byPhase.get(phase)!,
  );
  let circumference: number = 0;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < dense.length; ++i) {
    const point: AutoMovieVector3Tuple = dense[i]!;
    const next: AutoMovieVector3Tuple = dense[(i + 1) % dense.length]!;
    circumference += Math.hypot(
      next[0] - point[0],
      next[1] - point[1],
      next[2] - point[2],
    );
    minX = Math.min(minX, point[0]);
    maxX = Math.max(maxX, point[0]);
    minZ = Math.min(minZ, point[2]);
    maxZ = Math.max(maxZ, point[2]);
  }
  const value: IAutoMovieHumanNeckSurface.ISection = {
    chain: chain.name,
    stationMm: station,
    requestedHeight: requestedHeight * scale,
    centre: AutoMovieGeometrySolidVector.scale(axis, scale),
    frame: {
      origin: AutoMovieGeometrySolidVector.scale(frame.origin, scale),
      u: [...frame.u],
      v: [...frame.v],
    },
    points: points.map((point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      AutoMovieGeometrySolidVector.scale(point, scale),
    ),
    sourcePhases: [...phases],
    displayCoordinates: AutoMovieGeometryLoftParameter.phases(
      "arclength",
      points.map((point: AutoMovieVector3Tuple): [number, number] =>
        AutoMovieGeometryLoftFrame.local(frame, point),
      ),
    ),
    circumference: circumference * scale,
    breadth: (maxZ - minZ) * scale,
    depth: (maxX - minX) * scale,
  };
  return { success: true, value, warnings };
}
