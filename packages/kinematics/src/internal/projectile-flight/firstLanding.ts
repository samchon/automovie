import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieProjectileFlight,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IFloor } from "./IFloor";
import type { ILanding } from "./ILanding";

/**
 * The first ground patch that a flying sphere meets.
 *
 * pooltool b0d23067 pooltool/physics/utils.py:198-208,
 * tests/evolution/event_based/test_ball_table.py:31-67. A broad-phase
 * candidate alone cannot authorize a landing on a bounded floor.
 */
export function firstLanding(
  floor: IFloor,
  launch: Launch,
  arc: Flight & { readonly path?: IAutoMovieProjectileFlight },
):IAutoMovieResult<ILanding | null, IAutoMovieCompilerFinding, null> {
  const bound: IAutoMovieWorldBounds | null = arc.path
    ? Air.prepareDragSweep(launch, arc.path)
    : Air.resolveSweptSphereBounds(launch, arc);
  if (!bound) return motionFailure("motion.flight", "range", null, "a representable swept sphere",
    "The flight bounds overflow or collapse on the world coordinates.");
  const candidates: ReturnType<IFloor["within"]> = floor.within(bound);
  if (!candidates.success) return candidates;
  let first: ILanding | null = null;
  for (const shape of candidates.value) {
    const { geometry, id } = shape;
    if (!shape.anchored || geometry.kind !== "ground" ||
        (geometry.rule.kind !== "constant" && geometry.rule.kind !== "plane"))
      return motionFailure("motion.flight", "service", id, "a stationary ground patch of one plane",
        "The swept sphere may meet geometry without a supported contact law.");
    const { rule } = geometry;
    const slopeX: number = rule.kind === "plane" ? rule.slopeX : 0;
    const slopeZ: number = rule.kind === "plane" ? rule.slopeZ : 0;
    const height: number = rule.kind === "plane" ? rule.originHeight : rule.value;
    const normal: Vector = V.normalize({ x: -slopeX, y: 1, z: -slopeZ });
    const centre: number = height + launch.radius;
    // Detect this operation's own arithmetic overflow or indistinguishable radius.
    if (centre <= height || AutoMovieGeometryMath.overflowsBinary64(centre))
      return motionFailure("motion.flight", "range", id,
        "a resolvable sphere radius above the floor", "The contact centre cannot be distinguished from the surface.");
    const plane = { id, point: { x: 0, y: height, z: 0 }, normal, velocity: { x: 0, y: 0, z: 0 } };
    // A departing sphere starts on its patch. The rounding of its own
    // coordinates must not turn the departure into an overlap.
    const { x: ox, y: oy, z: oz } = launch.origin;
    const measured: number = V.dot(launch.origin, normal) - (height * normal.y + launch.radius);
    const rounding: number = 8 * Number.EPSILON *
      (Math.abs(ox) + Math.abs(oy) + Math.abs(oz) + Math.abs(height) + launch.radius);
    const gap: number = Math.abs(measured) <= rounding ? 0 : measured;
    const result: ReturnType<typeof Air.resolvePlaneImpact> = gap === 0 && V.dot(launch.velocity, normal) === 0
      ? { id, normal, before: arc.at(launch.scope.start), time: launch.scope.start,
        point: V.addScaled(launch.origin, normal, -launch.radius) }
      : arc.path ? Air.prepareDragLanding(launch, arc, plane, gap) : Air.resolvePlaneImpact(launch, arc, plane, gap);
    if (typeof result === "string") return motionFailure("motion.flight", "range", id,
      "an isolated contact from above", result);
    if (!result || result.time === launch.scope.end) continue;
    const { x, z } = result.point;
    const ground: ReturnType<IFloor["at"]> = floor.at({ spaceId: geometry.spaceId, surfaceId: geometry.surfaceId, x, z });
    if (!ground.success) return ground;
    const point: Vector = { x, y: height + slopeX * x + slopeZ * z, z };
    if (!ground.value || Math.abs(ground.value.height - point.y) > Film.FILM_REFINEMENT ||
        (ground.value.availableStart !== null && result.time < ground.value.availableStart))
      return motionFailure("motion.flight", "service", id, "a contact inside an available patch",
        "The crossing needs a boundary, hole or availability witness.");
    if (first && result.time === first.impact.time)
      return motionFailure("motion.flight", "conflict", id, "a single first contact",
        "Two patches have indistinguishable arrival times.");
    if (!first || result.time < first.impact.time) first = { shape, impact: {
      ...result, point,
      before: { position: V.addScaled(point, normal, launch.radius), velocity: result.before.velocity },
    } };
  }
  return { success: true, value: first };
}
