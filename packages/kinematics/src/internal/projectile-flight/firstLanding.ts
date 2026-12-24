import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieCompilerFinding,
  IAutoMovieProjectileFlight,
  IAutoMovieResult,
  IAutoMovieWorldBounds,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { IFloor } from "./IFloor";
import type { ILanding } from "./ILanding";

// pooltool b0d23067 pooltool/physics/utils.py:198-208,
// tests/evolution/event_based/test_ball_table.py:31-67. A broad-phase
// candidate alone cannot authorize a landing on a bounded floor.
export function firstLanding(
  floor: IFloor,
  launch: Launch,
  arc: Flight & { readonly path?: IAutoMovieProjectileFlight },
): IAutoMovieResult<ILanding | null, IAutoMovieCompilerFinding, null> {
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
        (geometry.rule.kind !== "constant" && (geometry.rule.kind !== "plane" ||
          geometry.rule.slopeX !== 0 || geometry.rule.slopeZ !== 0)))
      return motionFailure("motion.flight", "service", id, "a resolved stationary level ground patch",
        "The swept sphere may meet geometry without a supported contact law.");
    const height: number = geometry.rule.kind === "constant"
      ? geometry.rule.value
      : geometry.rule.originHeight;
    const centre: number = height + launch.radius;
    // Detect this operation's own arithmetic overflow or indistinguishable radius.
    if (centre <= height || AutoMovieGeometryMath.overflowsBinary64(centre))
      return motionFailure("motion.flight", "range", id,
        "a resolvable sphere radius above the floor", "The contact centre cannot be distinguished from the surface.");
    // Subtract the same represented centre used by the preceding impact.
    // Subtracting height and radius separately can turn departure into overlap.
    const gap: number = launch.origin.y - centre;
    const normal: Vector = { x: 0, y: 1, z: 0 };
    const result: ReturnType<typeof Air.resolvePlaneImpact> = gap === 0 && launch.velocity.y === 0
      ? {
          id,
          normal,
          before: arc.at(launch.scope.start),
          point: launch.origin,
          time: launch.scope.start,
        }
      : arc.path
        ? Air.prepareDragLanding(
            launch,
            arc,
            { id, point: { x: 0, y: height, z: 0 }, normal },
            gap,
          )
        : Air.resolvePlaneImpact(
            launch,
            arc,
            {
              id,
              point: { x: 0, y: height, z: 0 },
              normal,
              velocity: { x: 0, y: 0, z: 0 },
            },
            gap,
          );
    if (typeof result === "string") return motionFailure("motion.flight", "range", id,
      "an isolated contact from above", result);
    if (!result || result.time === launch.scope.end) continue;
    const { x, z } = result.point;
    const ground: ReturnType<IFloor["at"]> = floor.at({
      spaceId: geometry.spaceId,
      surfaceId: geometry.surfaceId,
      x,
      z,
    });
    if (!ground.success) return ground;
    if (!ground.value || ground.value.height !== height ||
        (ground.value.availableStart !== null &&
          result.time < ground.value.availableStart))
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
