import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryPlanarIntersectionOperations as Planar,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieEnvironmentGround,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMoviePlanarPoint as Point,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMoviePhysicsProp as Prop } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IFloor } from "./IFloor";

/**
 * Slide and roll a sphere along the ground patch that carries it.
 *
 * The law is the physics package's own contact with a rolling resistance. This
 * function only proves that the path stays on the patch. Air drag is left out,
 * because the ground forces of a ball that no longer bounces are much larger.
 */
export function prepareRollLeg(
  prop: string,
  floor: IFloor,
  shape: Shape,
  roll: Prop.IRoll,
): IAutoMovieResult<Flight, IAutoMovieCompilerFinding, null> {
  const { start, end, radius, surface } = roll;
  const { geometry } = shape;
  if (geometry.kind !== "ground") return motionFailure("motion.flight", "service", shape.id,
    "a ground patch under the rolling sphere", "Only a ground patch states where its surface ends.");
  const plan: ReturnType<typeof Prop.roll> = Prop.roll(roll);
  if (!plan.success) return motionFailure("motion.flight", "range", prop, "a resolved roll on its support",
    plan.errors[0]!.reason);
  const { at, rest } = plan.value;

  // No contact force along the plane exceeds friction, rolling resistance and
  // the slope together, and that bounds how far the path leaves its chord.
  const last: number = Math.min(end, rest);
  const pull: number = Gravity.STANDARD * (surface.friction + surface.resistance + 1);
  const count: number = Math.max(1, Math.ceil((last - start) * Math.sqrt(pull / (8 * Film.FILM_REFINEMENT))));
  const centres: Vector[] = [];
  for (let i: number = 0; i <= count; ++i)
    centres.push(at(start + (last - start) * (i / count)).transform.position);
  function under(centre: Vector): Point {
    return { x: centre.x - surface.normal.x * radius, y: centre.z - surface.normal.z * radius };
  }
  const rings: Point[][] = [geometry.boundary, ...geometry.holes].map((ring) =>
    ring.map(({ x, z }) => ({ x, y: z })));
  let from: Point = under(centres[0]!);
  const swept: IAutoMovieWorldBounds[] = [];
  const whole: IAutoMovieWorldBounds = { min: { ...centres[0]! }, max: { ...centres[0]! } };
  for (let i: number = 1; i < centres.length; ++i) {
    const a: Vector = centres[i - 1]!;
    const b: Vector = centres[i]!;
    const to: Point = under(b);
    for (const ring of rings) for (const [k, corner] of ring.entries())
      if (Planar.planarSegmentsMeet(from, to, corner, ring[(k + 1) % ring.length]!))
        return motionFailure("motion.flight", "service", shape.id, "a roll that stays on its ground patch",
          "The sphere rolls over the edge of the patch.");
    from = to;
    const box: IAutoMovieWorldBounds = {
      min: { x: Math.min(a.x, b.x) - radius, y: Math.min(a.y, b.y) - radius, z: Math.min(a.z, b.z) - radius },
      max: { x: Math.max(a.x, b.x) + radius, y: Math.max(a.y, b.y) + radius, z: Math.max(a.z, b.z) + radius },
    };
    swept.push(box);
    for (const axis of ["x", "y", "z"] as const) {
      whole.min[axis] = Math.min(whole.min[axis], box.min[axis]);
      whole.max[axis] = Math.max(whole.max[axis], box.max[axis]);
    }
  }
  const ground: ReturnType<IFloor["at"]> = floor.at({ spaceId: geometry.spaceId, surfaceId: geometry.surfaceId,
    x: from.x, z: from.y });
  if (!ground.success) return ground;
  const site: IAutoMovieEnvironmentGround | null = ground.value;
  if (!site || (site.availableStart !== null && start < site.availableStart))
    return motionFailure("motion.flight", "service", shape.id, "a roll that stays on its ground patch",
      "The sphere ends its roll outside the available patch.");
  const near: ReturnType<IFloor["within"]> = floor.within(whole);
  if (!near.success) return near;
  // The patch below is tangent to the sphere. Everything else must stay clear.
  for (const { id, bounds } of near.value) if (id !== shape.id && swept.some(({ min, max }) =>
    min.x < bounds.max.x && bounds.min.x < max.x && min.y < bounds.max.y && bounds.min.y < max.y &&
    min.z < bounds.max.z && bounds.min.z < max.z))
    return motionFailure("motion.flight", "service", id, "a roll that meets no other geometry",
      "The rolling sphere may strike geometry without a supported contact law.");
  // The plan holds still from its own end. A sphere still moving there reaches
  // the end of the window with its speed, which is the plan's left limit.
  const moving: number = end - Math.abs(end) * Number.EPSILON;
  return { success: true, value: {
    interval: { start, end },
    at(time) {
      const { transform, velocity } = at(rest > end ? Math.min(time, moving) : time);
      return { position: transform.position, velocity, rotation: transform.rotation };
    },
  } };
}
