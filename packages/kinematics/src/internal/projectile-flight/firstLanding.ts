import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IFloor } from "./IFloor";
import { planeImpact } from "./planeImpact";

export interface ILanding {
  readonly shape: Shape;
  readonly impact: Impact;
}

// Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:115-128,
// test/multibody_plant_free_body_test.cc:92-117. X and Z are linear. Only
// the Y coordinate can have an interior extremum, at zero vertical speed.
function swept({ origin, velocity, radius, scope }: Launch, arc: Flight): IAutoMovieWorldBounds {
  const last: Vector = arc.at(scope.end).position;
  const up: number = Math.min(Math.max(0, velocity.y / Gravity.STANDARD), scope.end - scope.start);
  return {
    min: {
      x: Math.min(origin.x, last.x) - radius,
      y: Math.min(origin.y, last.y) - radius,
      z: Math.min(origin.z, last.z) - radius,
    },
    max: {
      x: Math.max(origin.x, last.x) + radius,
      y: origin.y + up * (velocity.y - Gravity.STANDARD * up / 2) + radius,
      z: Math.max(origin.z, last.z) + radius,
    },
  };
}

// pooltool b0d23067 pooltool/physics/utils.py:198-208,
// tests/evolution/event_based/test_ball_table.py:31-67. A broad-phase
// candidate alone cannot authorize a landing on a bounded floor.
export function firstLanding(
  floor: IFloor,
  launch: Launch,
  arc: Flight,
): IAutoMovieResult<ILanding | null, IAutoMovieCompilerFinding, null> {
  const candidates = floor.within(swept(launch, arc));
  if (!candidates.success) return candidates;
  let first: ILanding | null = null;
  for (const shape of candidates.value) {
    const { geometry, id } = shape;
    if (!shape.anchored || geometry.kind !== "ground" || geometry.rule.kind !== "constant")
      return motionFailure("motion.flight", "service", id, "a resolved stationary level ground patch",
        "The swept sphere may meet geometry without a supported contact law.");
    const height: number = geometry.rule.value;
    const centre: number = height + launch.radius;
    if (!(centre > height && centre <= Number.MAX_VALUE)) return motionFailure("motion.flight", "range", id,
      "a resolvable sphere radius above the floor", "The contact centre cannot be distinguished from the surface.");
    // Subtract the same represented centre used by the preceding impact.
    // Subtracting height and radius separately can turn departure into overlap.
    const gap: number = launch.origin.y - centre;
    const normal: Vector = { x: 0, y: 1, z: 0 };
    const result = gap === 0 && launch.velocity.y === 0
      ? { id, normal, before: arc.at(launch.scope.start), point: launch.origin, time: launch.scope.start }
      : planeImpact(launch, arc, {
        id, point: { x: 0, y: height, z: 0 }, normal, velocity: { x: 0, y: 0, z: 0 },
      }, gap);
    if (typeof result === "string") return motionFailure("motion.flight", "range", id,
      "an isolated contact from above", result);
    if (!result || result.time === launch.scope.end) continue;
    const { x, z } = result.point;
    const ground = floor.at({ spaceId: geometry.spaceId, surfaceId: geometry.surfaceId, x, z });
    if (!ground.success) return ground;
    if (!ground.value || ground.value.height !== height ||
        (ground.value.availableStart !== null && result.time < ground.value.availableStart))
      return motionFailure("motion.flight", "service", id, "a contact inside an available level patch",
        "The crossing needs a boundary, hole or availability witness.");
    if (first && result.time === first.impact.time)
      return motionFailure("motion.flight", "conflict", id, "a single first contact",
        "Two patches have indistinguishable arrival times.");
    if (!first || result.time < first.impact.time) first = { shape, impact: {
      ...result, point: { x, y: height, z },
      before: { position: { x, y: centre, z }, velocity: result.before.velocity },
    } };
  }
  return { success: true, value: first };
}
