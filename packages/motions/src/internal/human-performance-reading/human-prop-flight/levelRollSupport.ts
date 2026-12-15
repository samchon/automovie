import { AutoMovieCorePhysics, AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieProjectile,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { ILegsProps } from "../../prop-flight/human-prop-outcome/ILegsProps";

interface ISection {
  id: string;
  start: number;
  end: number;
  points: readonly IAutoMovieVector3[];
}

/** Roundoff in world metres when joining coplanar hulls. */
const EPSILON: number = 1e-9;

/**
 * Follow the section of the fixed, level playing surface under a spherical
 * release. Only the connected interval at the launch carries the ball.
 * A gap in that interval returns the ball to gravity.
 */
export function levelRollSupport(
  self: IHumanPerformanceState,
  meeting: IAutoMovieMotionHumanPropOutcome.IMeeting,
  projectile: IAutoMovieProjectile,
  radius: number,
  resistance: number,
): ILegsProps["support"] {
  const { hit, struck }: IAutoMovieMotionHumanPropOutcome.IMeeting = meeting;
  const { velocity, gravity }: IAutoMovieProjectile = projectile;
  if (
    struck.kind !== "prop" ||
    meeting.surface !== undefined ||
    hit.normal === undefined ||
    hit.normal.y < 1 - EPSILON ||
    Math.abs(projectile.origin.y - radius - hit.point.y) > EPSILON ||
    velocity.y !== 0 ||
    gravity.x !== 0 || gravity.z !== 0 || gravity.y >= 0 ||
    projectile.drag !== undefined
  ) return undefined;
  const prop: IAutoMovieMotionHumanProp | undefined =
    findHumanProp(self, struck.subject)?.prop;
  const speed: number = Math.hypot(velocity.x, velocity.z);
  if (!prop?.fixed || prop.shapes === undefined || speed === 0) return undefined;

  const compose: ReturnType<typeof AutoMovieCoreRigidTransform.prepareCompose> =
    AutoMovieCoreRigidTransform.prepareCompose(prop.frame);
  const sections: ISection[] = [];
  for (const [index, shape] of prop.shapes.entries()) {
    if (shape.kind !== "hull" && shape.kind !== "box") continue;
    const place: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> =
      AutoMovieCoreRigidTransform.preparePoint(compose(shape.transform));
    const points: IAutoMovieVector3[] = AutoMovieCorePhysics.physicalShapeCore(shape)
      .map((local: IAutoMovieVector3): IAutoMovieVector3 => {
        const world: IAutoMovieVector3 = place(local);
        const x: number = world.x - hit.point.x;
        const z: number = world.z - hit.point.z;
        return {
          x: (x * velocity.x + z * velocity.z) / speed,
          y: world.y - hit.point.y,
          z: (z * velocity.x - x * velocity.z) / speed,
        };
      });
    if (points.some((p: IAutoMovieVector3): boolean => p.y > EPSILON)) continue;
    const top: IAutoMovieVector3[] = points.filter(
      (p: IAutoMovieVector3): boolean => p.y >= -EPSILON,
    );
    if (top.length < 3) continue;
    // Extreme crossings of the travel line with all vertex pairs give
    // the section of a convex face even when its vertices are unordered.
    let start: number = Infinity;
    let end: number = -Infinity;
    function include(x: number): void {
      start = Math.min(start, x);
      end = Math.max(end, x);
    }
    for (const a of top) {
      if (Math.abs(a.z) <= EPSILON) include(a.x);
      if (a.z >= -EPSILON) continue;
      for (const b of top)
        if (b.z > EPSILON)
          include((a.x * b.z - b.x * a.z) / (b.z - a.z));
    }
    if (start <= end)
      sections.push({
        id: `prop:${prop.subject}:${index}`,
        start,
        end,
        points,
      });
  }
  let distance: number = 0;
  const faces: Set<string> = new Set();
  for (const section of sections.sort(
    (a: ISection, b: ISection): number => a.start - b.start,
  )) {
    if (section.start > distance + EPSILON) break;
    if (section.end < -EPSILON) continue;
    distance = Math.max(distance, section.end);
    faces.add(section.id);
  }
  if (!faces.has(meeting.collider) || distance <= 0) return undefined;
  const square: number = speed ** 2 + 2 * resistance * gravity.y * distance;
  const edge: number = square <= 0
    ? Infinity
    : hit.time + 2 * distance / (speed + Math.sqrt(square));
  const receding: Set<string> = new Set();
  // A separating vertical plane through the lip bounds the hull behind
  // x - distance <= slope * z. When the squared speed across this plane
  // exceeds g*r, the falling centre stays farther than r from the lip:
  // (v*t)^2 + (r - g*t^2/2)^2 > r^2 until it clears the top.
  for (const section of sections) {
    if (!faces.has(section.id) || !Number.isFinite(edge)) continue;
    let low: number = -Infinity;
    let high: number = Infinity;
    for (const point of section.points) {
      const d: number = point.x - distance;
      if (point.z > EPSILON) low = Math.max(low, d / point.z);
      else if (point.z < -EPSILON) high = Math.min(high, d / point.z);
      else if (d > EPSILON) low = Infinity;
    }
    const slope: number = Math.max(low, Math.min(0, high));
    if (low <= high && square > -gravity.y * radius * (1 + slope ** 2))
      receding.add(section.id);
  }
  return { resistance, edge, faces, receding };
}
