import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Turning,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRelease } from "./IRelease";
import { targetFrame } from "./targetFrame";

/** The height of the level surface that a pushed ball bounces on. */
export function reboundPlane(
  release: Pick<IRelease, "row" | "time" | "prop">,
  reader: Reader,
  releases: ReadonlyMap<string, Pick<IRelease, "time">>,
  surface: Target | undefined,
): IAutoMovieResult<number, IAutoMovieCompilerFinding, null> {
  const { row, time, prop } = release;
  if (surface) {
    const path: readonly string[] = [...row.occurrence.path, "aim", "surface"];
    const frame: ReturnType<typeof targetFrame> = targetFrame(release, reader, releases, surface, time, path);
    if (!frame.success) return frame;
    const up: Vector = Q.rotateVector(frame.value.rotation, { x: 0, y: 1, z: 0 });
    const tilt: number = Math.atan2(V.length({ x: up.x, y: 0, z: up.z }), up.y) * Turning.RAD2DEG;
    // The closed inversion of one bounce holds for a level plane.
    if (tilt > Film.FILM_REFINEMENT_ANGLE) return motionFailure("motion.flight", "service", prop, "a level surface",
      "No law inverts a bounce on a tilted surface back to the hand.", path);
    return { success: true, value: frame.value.position.y };
  }
  const levels: Set<number> = new Set();
  for (const contact of reader.contacts)
    if (contact.performer === row.performer && contact.start <= time && contact.end >= time &&
        contact.support.kind === "ground") {
      const height: number | undefined = contact.support.frame?.position.y ?? contact.support.height;
      if (height !== undefined) levels.add(height);
    }
  const [floor] = levels;
  return levels.size === 1 && floor !== undefined ? { success: true, value: floor }
    : motionFailure("motion.flight", "reference", prop, "a single supporting plane at release",
      "The rebound has no unambiguous ground height.");
}
