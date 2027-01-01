import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { findingsOf } from "../finding-placing/findingsOf";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { sewnPoints } from "../rig-making/sewnPoints";
import { prepareDrawnRig } from "../skin-keys/prepareDrawnRig";
import type { ILooseRequest } from "./ILooseRequest";

type Support = AutoMoviePhysicsLooseSimulation.ISupport;

/**
 * Bind each fitted layer to the same sewn points as its loose sheet. Keep the
 * original clock across cuts so that closing does not restart on continuation.
 * Only this run owns the readers and the poses they read.
 */
export function fittedSupports(
  { staging, schedule: { seconds }, passes }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  members: readonly ILooseRequest.IMember[],
  interval: IAutoMovieMotionInterval,
  tell: (finding: IPasses.IFinding) => void,
  releases?: (() => void)[],
): readonly Support[] {
  if (interval.start >= interval.end) return [];
  const reserve = releases && passes.reserve;
  const supports: Support[] = [];
  for (const { part: { body, loose } } of members) {
    const { rig, fittings } = staging.bodies[body]!;
    if (loose === null || !fittings?.length) continue;
    const sheet = rig.rig.loose?.[loose];
    const source = staging.staging.bodies[body]!.rig;
    const occupied: IAutoMovieMotionInterval[] = [];
    for (const [index, fit] of fittings.entries()) {
      if (fit.part !== loose) continue;
      const { layer, carrier, closes } = fit;
      const during = { start: seconds[fit.from]!, end: seconds[fit.to]! };
      // A fit rejected on the full clock stays rejected after an earlier
      // fit ends. Only prepare readers for the part of the clock being run.
      const overlaps = occupied.some(({ start, end }) => start < during.end && during.start < end);
      if (!overlaps && during.start < during.end) occupied.push(during);
      if (during.start >= interval.end || during.end <= interval.start) continue;
      const segments = ["bodies", body, "fittings", index];
      if (overlaps) {
        tell(stagingFinding({
          kind: "conflict", severity: "warning", segments, value: layer, expected: "One fit at a time",
          reason: `A prior fit already supports this sheet during the fit of "${layer}". The first fit is kept.`,
          fix: "End one fit before the next begins.",
        }));
        continue;
      }
      const missing = (reason: string): void => tell(stagingFinding({
        kind: "missing", segments, value: layer, expected: "A sewn layer fitted to the carrier",
        reason, fix: "Use a sheet of the named dressing and a carrier with a posed rig.",
      }));
      if (sheet?.type !== "sheet" || !sheet.parts?.includes(AutoMovieGeometryGarment.namePart(layer)) ||
          source.type !== "reference" || source.target !== "dressing" || !passes.fitLayer) {
        missing(`No fitted surface is available for layer "${layer}" on this sheet.`);
        continue;
      }
      const reported = new Set<string>();
      const report = (answer: IAutoMovieStagingResult<unknown, unknown>): void => {
        for (const finding of findingsOf(answer)) {
          const key = AutoMovieGeometryPlainContentOperations.digestPlainContent(finding);
          if (reported.has(key)) continue;
          reported.add(key);
          tell({ ...finding, segments, causes: [finding] });
        }
      };
      const prepared = passes.fitLayer({ ...source, target: "dressing" }, layer);
      report(prepared);
      const reader = prepared.value;
      if (!reader) continue;
      const { cut, support } = reader.layer;
      const topology = cut.topology;
      if (!topology || reader.layer.id !== layer) {
        missing(`Layer "${layer}" has no matching sewn topology.`);
        continue;
      }
      if (topology.particles.some((particle) =>
        !Number.isInteger(particle) || particle < 0 || particle >= topology.masses.length)) {
        missing(`A vertex of "${layer}" refers to a particle outside its sewn topology.`);
        continue;
      }
      const points = sewnPoints(topology, support.fastened ?? [], { cut, ties: [] });
      const size = topology.particles.length;
      const count = Math.floor(sheet.rest.length / 3);
      const bytes = (size + count) * Uint32Array.BYTES_PER_ELEMENT;
      passes.debit?.("operations", 2 * size);
      passes.debit?.("traversed", bytes);
      const dropIndex = reserve?.(bytes);
      let dropValues: (() => void) | undefined;
      let dropSewn: (() => void) | undefined;
      releases?.push(() => {
        dropSewn?.();
        dropValues?.();
        dropIndex?.();
      });
      const rows = Uint32Array.from(topology.particles, (particle) => points[particle]!);
      const counts = new Uint32Array(sheet.rest.length / 3);
      for (const point of rows) ++counts[point]!;
      if (counts.includes(0) || rows.some((point) => point >= counts.length)) {
        releases?.pop()?.();
        missing(`The sewn points of "${layer}" do not match the ${counts.length} points of the sheet.`);
        continue;
      }
      const carrierRig = staging.bodies[carrier]!.rig;
      const drawn = prepareDrawnRig(carrierRig, reader.rig);
      const local = AutoMovieGeometryRigidTransform.inverse(drawn.root);
      let values: Float64Array | undefined;
      let sewn: Float64Array | null = null;
      supports.push({
        statement: -1, body, part: loose, during, ...(closes !== undefined && { closes }),
        read(second, side) {
          // The new joint values coexist with the cached pose until comparison.
          let dropPose = reserve?.(carrierRig.coordinates.length * Float64Array.BYTES_PER_ELEMENT);
          try {
            const placed = readPose({
              passes, staging, pieces, bodies: [carrier], second, side: side === "before" ? "left" : "right",
            });
            report(placed);
            const pose = placed.value?.bodies[0];
            if (!pose) return null;
            // Moving the whole body does not change the fit in model space.
            let same = values !== undefined && pose.values.length === values.length;
            for (let i = 0; same && i < pose.values.length; ++i) {
              passes.debit?.("operations", 1);
              passes.debit?.("traversed", 2 * Float64Array.BYTES_PER_ELEMENT);
              same = Object.is(pose.values[i], values![i]);
            }
            if (!same) {
              const posed = drawn.pose(pose.values);
              try {
                const answer = reader.read(posed);
                report(answer);
                // Invalidate the old fit before freeing it. A refused reservation
                // or interrupted average must leave the same pose retryable.
                values = undefined;
                dropValues?.();
                dropValues = undefined;
                sewn = null;
                dropSewn?.();
                dropSewn = undefined;
                const vertices = answer.value;
                if (!vertices || vertices.length !== 3 * rows.length) {
                  // A completed negative reading is reusable, unlike an interrupted one.
                  values = pose.values;
                  dropValues = dropPose;
                  dropPose = undefined;
                  return null;
                }
                // Match writeGarmentSheet's average before releasing the fitted vertices.
                passes.debit?.("operations", vertices.length);
                passes.debit?.("traversed", vertices.byteLength);
                const release = reserve?.(3 * counts.length * Float64Array.BYTES_PER_ELEMENT);
                try {
                  const next = new Float64Array(3 * counts.length);
                  for (const [row, point] of rows.entries())
                    for (let axis = 0; axis < 3; ++axis)
                      next[3 * point + axis]! += vertices[3 * row + axis]! / counts[point]!;
                  sewn = next;
                  dropSewn = release;
                  values = pose.values;
                  dropValues = dropPose;
                  dropPose = undefined;
                } catch (error) {
                  release?.();
                  throw error;
                }
              } finally {
                reader.release?.();
              }
            }
            if (!sewn) return null;
            const world = AutoMovieGeometryRigidTransform.preparePoint(AutoMovieGeometryRigidTransform.prepareCompose(pose.root)(local));
            passes.debit?.("operations", sewn.length);
            passes.debit?.("traversed", sewn.byteLength);
            const dropWorld = reserve?.(sewn.byteLength);
            try {
              const result = new Float64Array(sewn.length);
              for (let i = 0; i < result.length; i += 3) {
                const { x, y, z } = world(vectorAt(sewn, i));
                result[i] = x;
                result[i + 1] = y;
                result[i + 2] = z;
              }
              return result;
            } finally {
              // The simulation caller holds the returned buffer on adoption.
              dropWorld?.();
            }
          } finally {
            dropPose?.();
          }
        },
      });
    }
  }
  return supports;
}
