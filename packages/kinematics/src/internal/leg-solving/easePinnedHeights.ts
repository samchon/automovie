import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelFrame } from "../mass-movement/ILevelFrame";
import type { IMassStretch } from "../mass-movement/IMassStretch";
import type { IMassTrack } from "../mass-movement/IMassTrack";
import { SIN_FLOOR } from "./SIN_FLOOR";
import { smoothTwoLinkSnap } from "./smoothTwoLinkSnap";

/**
 * Ease only the free heights of a borne run before its rates are chosen.
 * A mass and a reach centre differ by the vector between the two joints
 * at the ends of the chain. Lowering both the root and the mass by the
 * same amount therefore leaves each contact at its original place.
 */
export function easePinnedHeights({
  own, first, inside, stretches, level, frame, goes, comes, fallOver,
}: {
  readonly own: { readonly second: number; readonly place: IAutoMovieVector3; readonly passes?: boolean }[];
  readonly first: number;
  readonly inside: readonly number[];
  readonly stretches: readonly IMassStretch[];
  readonly level: IMassTrack;
  readonly frame: ILevelFrame;
  readonly goes: readonly IAutoMovieVector3[];
  readonly comes: readonly IAutoMovieVector3[];
  readonly fallOver: (key: number) => number;
}): void {
  // Each change of support ends a stencil, even if its two sides coincide.
  for (let start = 0; start < own.length - 1;) {
    const index = inside[first + start]!;
    let end = start + 1;
    while (end < own.length - 1 && inside[first + end] === index) ++end;
    if (end - start >= 2) ease(start, end, stretches[index]!);
    start = end;
  }

  function ease(start: number, end: number, stretch: IMassStretch): void {
    const { source: { reaches, leads, contacts }, law, holders } = stretch;
    if (law !== "borne" || holders.length || leads?.length || !reaches?.length ||
      contacts.some(({ slides }) => slides?.length) ||
      reaches.some(({ fixed, bars }) => !fixed || !bars)) return;
    const count = end - start + 1;
    const minShift = new Float64Array(count);
    let free = false;
    for (let i = start + 1; i < end; ++i) {
      if (!own[i]!.passes) continue;
      // Keep the fall allowed by each adjacent cubic, relative to its carrier.
      const key = first + i;
      const y = own[i]!.place.y;
      minShift[i - start] = Math.min(0, Math.max(
        own[i - 1]!.place.y - y - fallOver(key - 1),
        own[i + 1]!.place.y - y - fallOver(key),
      ));
      free ||= minShift[i - start]! < 0;
    }
    if (!free) return;
    const seconds = own.slice(start, end + 1).map(({ second }) => second);
    const roots = seconds.map((second, i) => {
      const { x, z } = level.read(second, i === 0 ? "right" : "left").place;
      return { x, y: (i === 0 ? goes : comes)[first + start + i]!.y, z };
    });
    const active = new Uint8Array(count).fill(1);
    const values = new Float64Array(3);
    const chains: smoothTwoLinkSnap.IChain[] = [];
    const pinsByKey: {
      readonly displacement: IAutoMovieVector3;
      readonly firstLength: number;
      readonly secondLength: number;
    }[][] = Array.from({ length: count }, () => []);
    let extending = false;
    for (const { middle, bars, folded } of reaches) {
      const [upperLength, lowerLength] = bars!;
      const targets = seconds.map((second, i) => {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(middle, second, i === 0 ? "right" : "left", values);
        return frame.enter({ x: values[0]!, y: values[1]!, z: values[2]! });
      });
      for (let i = 0; i < count; ++i) {
        const a = roots[i]!;
        const b = targets[i]!;
        const x = a.x - b.x;
        const z = a.z - b.z;
        const across = x * x + z * z;
        const rise = a.y - b.y;
        const minimum = folded ?? 0;
        const low = Math.sqrt(Math.max(0, minimum * minimum - across));
        if (rise < low) return;
        minShift[i] = Math.max(minShift[i]!, low - rise);
        pinsByKey[i]!.push({
          displacement: { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z },
          firstLength: upperLength,
          secondLength: lowerLength,
        });
        const cosine = (across + rise * rise - upperLength * upperLength - lowerLength * lowerLength) /
          (2 * upperLength * lowerLength);
        if (minShift[i]! < 0 && cosine > 0 && 1 - cosine * cosine < SIN_FLOOR * SIN_FLOOR)
          extending = true;
      }
      chains.push({ roots, targets, active, upperLength, lowerLength });
    }
    if (!extending) return;
    // Certify exact outward-rounded vertical shift feasibility (including inner reach holes
    // |b - c|) via Geometry's boundTwoLinkAxisReach before invoking smoothTwoLinkSnap.
    const maxShift = new Float64Array(count);
    for (let i = 1; i < count - 1; ++i) {
      if (minShift[i]! >= 0) continue;
      const reached = AutoMovieGeometryRigRoomOperations.boundTwoLinkAxisReach(
        { x: 0, y: 1, z: 0 },
        { least: minShift[i]!, most: 0 },
        pinsByKey[i]!,
        0,
      );
      if (reached.status !== "feasible" || reached.intervals.length === 0) {
        minShift[i] = 0;
        continue;
      }
      // Keep the highest feasible shift interval touching or nearest below 0 so inner reach
      // holes are never crossed during continuous lowering.
      const top = reached.intervals[reached.intervals.length - 1]!;
      minShift[i] = Math.max(minShift[i]!, top.least);
      maxShift[i] = Math.min(0, top.most);
    }
    const result = smoothTwoLinkSnap({
      chains, seconds, axis: { x: 0, y: 1, z: 0 }, minShift, maxShift,
    });
    if (!result.feasible || result.finalObjective >= result.initialObjective ||
      result.peakAccelerationAfter > result.peakAccelerationBefore ||
      result.peakJerkAfter > result.peakJerkBefore) return;
    for (let i = start + 1; i < end; ++i) {
      const shift = result.shifts[i - start]!;
      if (shift === 0) continue;
      const key = own[i]!;
      own[i] = { ...key, passes: false, place: { ...key.place, y: key.place.y + shift } };
    }
  }
}
